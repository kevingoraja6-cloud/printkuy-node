import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const workLabels: Record<string,string> = { Pesanan_diterima:'Pesanan diterima', Dibatalkan:'Dibatalkan', Sedang_dicetak:'Sedang dicetak', Pemeriksaan_kualitas:'Pemeriksaan kualitas', Siap_diambil_dikirim:'Siap diambil / dikirim', Selesai:'Selesai' };
const paymentLabels: Record<string,string> = { Menunggu_Pembayaran:'Menunggu Pembayaran', Menunggu_Verifikasi:'Menunggu Verifikasi', Lunas:'Lunas', Ditolak:'Dibatalkan' };

type OrderWithRelations = Prisma.PesananGetPayload<{ include: { detail: true; ulasan: true } }>;

function present(order: OrderWithRelations) {
  return { id:order.id, kodePesanan:order.kodePesanan, namaPenerima:order.namaPenerima, noWhatsApp:order.noWhatsApp, metodeTerima:order.metodeTerima === 'Ambil_di_tempat' ? 'Ambil di tempat' : 'Kirim ke alamat', alamatKirim:order.alamatKirim, catatan:order.catatan, subtotal:order.subtotal, diskon:order.diskon, ongkir:order.ongkir, totalBayar:order.totalBayar, metodeBayar:order.metodeBayar, paymentType:order.paymentType, statusBayar:paymentLabels[order.statusBayar] || order.statusBayar, statusPembayaran:order.statusPembayaran, statusPesanan:workLabels[order.statusPesanan] || order.statusPesanan, tanggalPesan:order.tanggalPesan, detail:order.detail.map((line)=>({ namaFile:line.namaFile, ukuranKertas:line.ukuranKertas, warnaCetak:line.warnaCetak, sisiCetak:line.sisiCetak, jilid:line.jilid, jumlahHalaman:line.jumlahHalaman, jumlahRangkap:line.jumlahRangkap, subtotal:line.subtotal })), ulasan:order.ulasan ? { rating:order.ulasan.rating, komentar:order.ulasan.komentar } : null };
}

export async function GET(request: Request) {
  try {
    const user = await getSession();
    const url = new URL(request.url);
    const code = String(url.searchParams.get('kode') || '').trim();
    if (user) {
      const orders = await prisma.pesanan.findMany({ where: { idUser:user.id, ...(code ? { kodePesanan:code } : {}) }, include:{ detail:true, ulasan:true }, orderBy:{ tanggalPesan:'desc' }, take:100 });
      return NextResponse.json({ orders:orders.map(present) });
    }
    const phone = String(url.searchParams.get('no_whatsapp') || '').trim();
    if (!code || !phone) return NextResponse.json({ error:'Masuk untuk melihat riwayat, atau isi kode pesanan dan nomor WhatsApp.' }, { status:400 });
    const order = await prisma.pesanan.findFirst({ where:{ kodePesanan:code, noWhatsApp:phone }, include:{ detail:true, ulasan:true } });
    if (!order) return NextResponse.json({ error:'Pesanan tidak ditemukan.' }, { status:404 });
    return NextResponse.json({ orders:[present(order)] });
  } catch { return NextResponse.json({ error:'Riwayat pesanan tidak dapat dimuat.' }, { status:500 }); }
}
