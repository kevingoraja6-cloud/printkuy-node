import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { calculateOrderQuote, type CheckoutLineInput } from '@/lib/order-pricing';

export async function POST(request: Request) {
  if (!await getSession()) return NextResponse.json({ error: 'Masuk untuk menggunakan kode promo.' }, { status: 401 });
  try {
    const body = await request.json();
    const quote = await calculateOrderQuote(body.items as CheckoutLineInput[], String(body.kodePromo || ''), String(body.metodeTerima || 'Ambil di tempat'));
    return NextResponse.json({ subtotal: quote.subtotal, diskon: quote.discount, ongkir: quote.shipping, total: quote.total, kodePromo: quote.promoCode, deskripsiPromo: quote.promoDescription });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Promo tidak dapat diperiksa.' }, { status: 400 });
  }
}
