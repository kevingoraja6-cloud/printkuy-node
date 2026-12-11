import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const key = process.env.MIDTRANS_SERVER_KEY;
    if (!key || !data.order_id || !data.status_code || !data.gross_amount || !data.signature_key) return NextResponse.json({ error: 'Notifikasi tidak valid.' }, { status: 400 });
    const expected = createHash('sha512').update(`${data.order_id}${data.status_code}${data.gross_amount}${key}`).digest();
    const provided = Buffer.from(String(data.signature_key), 'hex');
    if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) return NextResponse.json({ error: 'Signature tidak valid.' }, { status: 403 });
    const order = await prisma.pesanan.findUnique({ where: { kodePesanan: String(data.order_id) } });
    if (!order || !order.metodeBayar.toLowerCase().includes('midtrans') || Math.round(Number(data.gross_amount)) !== order.totalBayar) return NextResponse.json({ error: 'Pesanan atau nominal transaksi tidak cocok.' }, { status: 404 });
    const paid = ['settlement','capture'].includes(data.transaction_status) && (data.fraud_status || 'accept') === 'accept';
    const rejected = ['deny','cancel','expire','failure'].includes(data.transaction_status);
    if (paid) await prisma.pesanan.update({ where: { id: order.id }, data: { statusBayar: 'Lunas', statusPembayaran: 'Terverifikasi', paymentType: String(data.payment_type || '').slice(0, 50) || null, ...(order.statusPesanan === 'Pesanan_diterima' ? { statusPesanan: 'Sedang_dicetak' } : {}) } });
    else if (rejected && order.statusBayar !== 'Lunas') await prisma.pesanan.update({ where: { id: order.id }, data: { statusBayar: 'Ditolak', statusPembayaran: data.transaction_status } });
    else if (order.statusBayar !== 'Lunas') await prisma.pesanan.update({ where: { id: order.id }, data: { statusPembayaran: data.transaction_status } });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: 'Notifikasi pembayaran gagal diproses.' }, { status: 500 }); }
}
