import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCoreApi } from '@/lib/midtrans';

async function getStatus(code: string) {
  return getCoreApi().transaction.status(code);
}

export async function POST(request: Request) {
  try {
    const { kodePesanan } = await request.json();
    const code = String(kodePesanan || '').trim();
    const order = await prisma.pesanan.findUnique({ where: { kodePesanan: code } });
    if (!order || !order.metodeBayar.toLowerCase().includes('midtrans')) return NextResponse.json({ error: 'Pesanan Midtrans tidak ditemukan.' }, { status: 404 });
    const status = await getStatus(code);
    if (status.order_id !== code || Math.round(Number(status.gross_amount)) !== order.totalBayar) return NextResponse.json({ error: 'Nominal transaksi tidak sesuai dengan invoice.' }, { status: 409 });
    const paid = ['settlement','capture'].includes(status.transaction_status) && (status.fraud_status || 'accept') === 'accept';
    const rejected = ['deny','cancel','expire','failure'].includes(status.transaction_status);
    if (paid) {
      await prisma.pesanan.update({ where: { id: order.id }, data: { statusBayar: 'Lunas', statusPembayaran: 'Terverifikasi', paymentType: String(status.payment_type || '').slice(0, 50) || null, ...(order.statusPesanan === 'Pesanan_diterima' ? { statusPesanan: 'Sedang_dicetak' } : {}) } });
    } else if (rejected && order.statusBayar !== 'Lunas') {
      await prisma.pesanan.update({ where: { id: order.id }, data: { statusBayar: 'Ditolak', statusPembayaran: status.transaction_status } });
    } else if (order.statusBayar !== 'Lunas') {
      await prisma.pesanan.update({ where: { id: order.id }, data: { statusPembayaran: status.transaction_status } });
    }
    return NextResponse.json({ kodePesanan: code, statusBayar: paid ? 'Lunas' : rejected ? 'Ditolak' : order.statusBayar, statusPembayaran: status.transaction_status, paymentType: status.payment_type || null });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Status Midtrans belum dapat diverifikasi.' }, { status: 502 });
  }
}
