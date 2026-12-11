import { get } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const user = await getSession();
  if (!user || user.role !== 'admin') return NextResponse.json({ error:'Akses admin diperlukan.' }, { status:403 });
  try {
    const pathname = new URL(request.url).searchParams.get('pathname') || '';
    const exists = await prisma.detailPesanan.findFirst({ where:{ filePath:pathname }, select:{ id:true } });
    if (!exists || !pathname) return NextResponse.json({ error:'File pesanan tidak ditemukan.' }, { status:404 });
    const blob = await get(pathname,{access:'private'});
    if (!blob || blob.statusCode !== 200 || !blob.stream) return NextResponse.json({ error:'File tidak tersedia.' }, { status:404 });
    return new NextResponse(blob.stream,{headers:{'Content-Type':blob.blob.contentType||'application/octet-stream','Content-Disposition':'attachment','X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store'}});
  } catch { return NextResponse.json({ error:'File pesanan tidak dapat diambil.' }, { status:500 }); }
}
