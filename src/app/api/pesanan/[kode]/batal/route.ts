import { NextResponse } from 'next/server';
import { StatusPesanan } from '@prisma/client';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const eligibleWorkStatuses: StatusPesanan[] = [StatusPesanan.Pesanan_diterima];

async function cancelOrder(request: Request, { params }: { params: Promise<{ kode: string }> }) {
  try {
    const { kode } = await params;
    const orderCode = decodeURIComponent(kode).trim();
    if (!orderCode) {
      return NextResponse.json({ success: false, message: 'Kode pesanan wajib diisi.' }, { status: 400 });
    }

    const user = await getSession();
    const phone = String(new URL(request.url).searchParams.get('no_whatsapp') || '').trim();
    const order = await prisma.pesanan.findUnique({ where: { kodePesanan: orderCode } });
    if (!order || (user ? order.idUser !== user.id : !phone || order.noWhatsApp !== phone)) {
      return NextResponse.json({ success: false, message: 'Pesanan tidak ditemukan.' }, { status: 404 });
    }

    const isMidtrans = order.metodeBayar.toLowerCase().includes('midtrans');
    const paymentEligible = !isMidtrans || (
      order.statusBayar !== 'Lunas' &&
      order.statusPembayaran !== 'Lunas' &&
      order.statusPembayaran !== 'Terverifikasi'
    );
    if (!eligibleWorkStatuses.includes(order.statusPesanan) || !paymentEligible) {
      return NextResponse.json({ success: false, message: 'Pesanan sudah diproses dan tidak dapat dibatalkan.' }, { status: 409 });
    }

    if (isMidtrans && process.env.MIDTRANS_SERVER_KEY) {
      const credentials = Buffer.from(`${process.env.MIDTRANS_SERVER_KEY}:`).toString('base64');
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      try {
        await fetch(`https://api.sandbox.midtrans.com/v2/${encodeURIComponent(orderCode)}/cancel`, {
          method: 'POST',
          headers: { Authorization: `Basic ${credentials}`, 'Content-Type': 'application/json' },
          cache: 'no-store',
          signal: controller.signal,
        });
      } catch {
        // Midtrans can return 404 before a payment method is selected; continue deleting locally.
      } finally {
        clearTimeout(timeout);
      }
    }

    const deleted = await prisma.$transaction(async (tx) => {
      const stillEligible = await tx.pesanan.findFirst({
        where: {
          id: order.id,
          statusPesanan: { in: eligibleWorkStatuses },
          ...(isMidtrans ? { statusBayar: { not: 'Lunas' }, statusPembayaran: { notIn: ['Lunas', 'Terverifikasi'] } } : {}),
        },
        select: { id: true },
      });
      if (!stillEligible) return false;

      await tx.ulasan.deleteMany({ where: { idPesanan: order.id } });
      await tx.detailPesanan.deleteMany({ where: { idPesanan: order.id } });
      await tx.pesanan.delete({ where: { id: order.id } });
      return true;
    });

    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Pesanan sudah diproses dan tidak dapat dibatalkan.' }, { status: 409 });
    }
    return NextResponse.json({ success: true, message: 'Pesanan berhasil dibatalkan dan dihapus.' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Pembatalan pesanan gagal.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(request: Request, context: { params: Promise<{ kode: string }> }) {
  return cancelOrder(request, context);
}

export async function DELETE(request: Request, context: { params: Promise<{ kode: string }> }) {
  return cancelOrder(request, context);
}
