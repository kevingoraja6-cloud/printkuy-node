import { randomBytes } from 'node:crypto';
import { head } from '@vercel/blob';
import { access } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { calculateOrderQuote, type CheckoutLineInput } from '@/lib/order-pricing';
import { getSnap } from '@/lib/midtrans';

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Masuk terlebih dahulu untuk membuat pesanan.' }, { status: 401 });
  try {
    const body = await request.json();
    const name = String(body.namaPenerima || '').trim();
    const phone = String(body.noWhatsApp || '').trim();
    const delivery = String(body.metodeTerima || 'Ambil di tempat');
    const address = String(body.alamatKirim || '').trim();
    const note = String(body.catatan || '').trim();
    const method = String(body.metodeBayar || '');
    const pathname = String(body.file?.pathname || '');
    const filename = String(body.file?.filename || '').trim();
    if (!name || name.length > 120 || !/^[0-9+(). -]{8,30}$/.test(phone)) return NextResponse.json({ error: 'Nama penerima atau nomor WhatsApp tidak valid.' }, { status: 400 });
    if (!['midtrans','cod'].includes(method)) return NextResponse.json({ error: 'Pilih metode pembayaran yang tersedia.' }, { status: 400 });
    if (delivery === 'Kirim ke alamat' && !address) return NextResponse.json({ error: 'Alamat pengiriman wajib diisi.' }, { status: 400 });
    if (!['Ambil di tempat','Kirim ke alamat'].includes(delivery)) return NextResponse.json({ error: 'Metode penerimaan tidak valid.' }, { status: 400 });
    if (!filename || filename.length > 255 || pathname.includes('..')) return NextResponse.json({ error: 'Upload dokumen cetak yang valid terlebih dahulu.' }, { status: 400 });
    if (pathname.startsWith(`local/uploads/${user.id}-`) && process.env.NODE_ENV !== 'production') {
      const localPath = path.join(process.cwd(), 'public', 'uploads', path.basename(pathname));
      await access(localPath);
    } else {
      if (!pathname.startsWith(`${user.id}/`)) return NextResponse.json({ error: 'Upload dokumen cetak yang valid terlebih dahulu.' }, { status: 400 });
      const blob = await head(pathname);
      if (!blob || !blob.pathname.startsWith(`${user.id}/`)) return NextResponse.json({ error: 'Dokumen tidak ditemukan pada penyimpanan.' }, { status: 400 });
    }

    const quote = await calculateOrderQuote(body.items as CheckoutLineInput[], String(body.kodePromo || ''), delivery);
    const kodePesanan = `PK-${new Date().getFullYear()}-${randomBytes(5).toString('hex').toUpperCase()}`;
    let snapToken: string | null = null;
    if (method === 'midtrans') {
      const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;
      const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || new URL(request.url).origin).replace(/\/$/, '');
      if (!clientKey) throw new Error('NEXT_PUBLIC_MIDTRANS_CLIENT_KEY belum dikonfigurasi.');
      const transaction = await getSnap().createTransaction({
        transaction_details: { order_id: kodePesanan, gross_amount: quote.total },
        customer_details: { first_name: name, email: user.email, phone },
        callbacks: { finish: `${baseUrl}/konfirmasi/${encodeURIComponent(kodePesanan)}` },
      });
      snapToken = transaction.token;
    }

    const order = await prisma.pesanan.create({
      data: {
        idUser: user.id,
        kodePesanan,
        namaPenerima: name,
        noWhatsApp: phone,
        metodeTerima: delivery === 'Kirim ke alamat' ? 'Kirim_ke_alamat' : 'Ambil_di_tempat',
        alamatKirim: delivery === 'Kirim ke alamat' ? address : null,
        ongkir: quote.shipping,
        catatan: note || null,
        kodePromo: quote.promoCode,
        diskon: quote.discount,
        subtotal: quote.subtotal,
        totalBayar: quote.total,
        metodeBayar: method === 'midtrans' ? 'Midtrans Snap' : 'Bayar di Tempat',
        snapToken,
        statusBayar: 'Menunggu_Pembayaran',
        statusPembayaran: method === 'cod' ? 'Bayar di Tempat (COD)' : 'Menunggu Pembayaran',
        detail: { create: quote.details.map((line) => ({ idLayanan: line.layananId, namaFile: filename, filePath: pathname, ukuranKertas: line.paper, warnaCetak: line.color, sisiCetak: line.sides, jilid: line.binding, jumlahHalaman: line.pages, jumlahRangkap: line.copies, hargaSatuan: line.hargaSatuan, subtotal: line.subtotal })) },
      },
    });
    return NextResponse.json({ ok: true, kodePesanan: order.kodePesanan, snapToken, metodeBayar: method, totalBayar: order.totalBayar }, { status: 201 });
  } catch (error) {
    console.error('checkout failed', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Checkout gagal. Coba kembali.' }, { status: 400 });
  }
}
