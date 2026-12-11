import { NextResponse } from 'next/server';
import { StatusBayar, StatusPesanan } from '@prisma/client';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const workStatuses = ['Pesanan diterima','Sedang dicetak','Pemeriksaan kualitas','Siap diambil / dikirim','Selesai','Dibatalkan'];
const workValues: Record<string,StatusPesanan> = { 'Pesanan diterima':StatusPesanan.Pesanan_diterima, 'Sedang dicetak':StatusPesanan.Sedang_dicetak, 'Pemeriksaan kualitas':StatusPesanan.Pemeriksaan_kualitas, 'Siap diambil / dikirim':StatusPesanan.Siap_diambil_dikirim, Selesai:StatusPesanan.Selesai, Dibatalkan:StatusPesanan.Dibatalkan };
const paymentStatuses = ['Menunggu Pembayaran','Bayar di Tempat (COD)','Lunas','Dibatalkan'];

export async function PATCH(request: Request) {
  const user = await getSession();
  if (!user || user.role !== 'admin') return NextResponse.json({ error:'Akses admin diperlukan.' }, { status:403 });
  try {
    const body = await request.json();
    const kodePesanan = String(body.kodePesanan || '');
    if (!kodePesanan) return NextResponse.json({ error:'Kode pesanan wajib diisi.' }, { status:400 });
    if (body.statusPesanan !== undefined) {
      const mapped = workValues[String(body.statusPesanan)];
      if (!mapped) return NextResponse.json({ error:'Status pengerjaan tidak valid.' }, { status:400 });
      const result = await prisma.pesanan.updateMany({ where:{ kodePesanan }, data:{ statusPesanan:mapped } });
      return result.count ? NextResponse.json({ ok:true }) : NextResponse.json({ error:'Pesanan tidak ditemukan.' }, { status:404 });
    }
    const status = String(body.statusPembayaran || '');
    if (!paymentStatuses.includes(status)) return NextResponse.json({ error:'Status pembayaran tidak valid.' }, { status:400 });
    const order = await prisma.pesanan.findUnique({ where:{ kodePesanan }, select:{ id:true, metodeBayar:true } });
    if (!order) return NextResponse.json({ error:'Pesanan tidak ditemukan.' }, { status:404 });
    const isMidtrans = order.metodeBayar.toLowerCase().includes('midtrans');
    if (status === 'Bayar di Tempat (COD)' && isMidtrans) return NextResponse.json({ error:'Status COD hanya berlaku untuk pesanan COD.' }, { status:400 });
    const statusBayar:StatusBayar = status === 'Lunas' ? StatusBayar.Lunas : status === 'Dibatalkan' ? StatusBayar.Ditolak : StatusBayar.Menunggu_Pembayaran;
    await prisma.pesanan.update({ where:{ id:order.id }, data:{ statusBayar, statusPembayaran:status } });
    return NextResponse.json({ ok:true });
  } catch { return NextResponse.json({ error:'Status pesanan gagal diperbarui.' }, { status:500 }); }
}
