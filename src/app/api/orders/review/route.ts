import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error:'Masuk untuk mengirim ulasan.' }, { status:401 });
  try {
    const body = await request.json();
    const kodePesanan = String(body.kodePesanan || '');
    const rating = Number(body.rating);
    const komentar = String(body.komentar || '').trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || komentar.length < 3 || komentar.length > 1000) return NextResponse.json({ error:'Rating harus 1–5 dan ulasan 3–1000 karakter.' }, { status:400 });
    const order = await prisma.pesanan.findFirst({ where:{ kodePesanan, idUser:user.id, statusPesanan:'Selesai', statusBayar:'Lunas' }, select:{ id:true } });
    if (!order) return NextResponse.json({ error:'Ulasan tersedia setelah pesanan lunas dan selesai.' }, { status:400 });
    await prisma.ulasan.create({ data:{ idPesanan:order.id, idUser:user.id, rating, komentar } });
    return NextResponse.json({ ok:true }, { status:201 });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') return NextResponse.json({ error:'Pesanan ini sudah memiliki ulasan.' }, { status:409 });
    return NextResponse.json({ error:'Ulasan gagal disimpan.' }, { status:500 });
  }
}
