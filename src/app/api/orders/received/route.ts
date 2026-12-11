import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error:'Masuk untuk mengonfirmasi penerimaan pesanan.' }, { status:401 });
  try {
    const { kodePesanan } = await request.json();
    const order = await prisma.pesanan.findFirst({ where:{ kodePesanan:String(kodePesanan || ''), idUser:user.id, statusPesanan:'Siap_diambil_dikirim' }, select:{ id:true, metodeBayar:true } });
    if (!order) return NextResponse.json({ error:'Pesanan tidak ditemukan atau belum siap diterima.' }, { status:404 });
    const isCod = !order.metodeBayar.toLowerCase().includes('midtrans');
    const update = await prisma.pesanan.updateMany({ where:{ id:order.id, idUser:user.id, statusPesanan:'Siap_diambil_dikirim' }, data:{ statusPesanan:'Selesai', ...(isCod ? { statusBayar:'Lunas', statusPembayaran:'Lunas' } : {}) } });
    if (!update.count) return NextResponse.json({ error:'Status pesanan sudah berubah.' }, { status:409 });
    return NextResponse.json({ ok:true });
  } catch { return NextResponse.json({ error:'Konfirmasi penerimaan gagal disimpan.' }, { status:500 }); }
}
