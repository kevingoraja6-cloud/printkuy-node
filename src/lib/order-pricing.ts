import { prisma } from '@/lib/prisma';
import { calculatePrintPrice } from '@/lib/services';

export type CheckoutLineInput = {
  serviceId: number;
  paper: string;
  color: string;
  sides: string;
  binding: string;
  pages: number;
  copies: number;
};

export async function calculateOrderQuote(lines: CheckoutLineInput[], code: string, delivery: string) {
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > 20) throw new Error('Keranjang kosong atau jumlah layanan melebihi batas.');
  const validDelivery = ['Ambil di tempat', 'Kirim ke alamat'].includes(delivery);
  if (!validDelivery) throw new Error('Metode penerimaan tidak valid.');
  const normalized = lines.map((line) => ({ ...line, serviceId: Number(line.serviceId), pages: Number(line.pages), copies: Number(line.copies) }));
  if (normalized.some((line) => !Number.isInteger(line.serviceId) || line.serviceId < 1 || !['A4','F4','A3'].includes(line.paper) || !['Hitam Putih','Berwarna'].includes(line.color) || !['Satu Sisi','Dua Sisi'].includes(line.sides) || !['Tanpa Jilid','Jilid Spiral','Hardcover'].includes(line.binding) || !Number.isInteger(line.pages) || line.pages < 1 || line.pages > 10000 || !Number.isInteger(line.copies) || line.copies < 1 || line.copies > 500)) throw new Error('Spesifikasi cetak tidak valid.');
  const ids = [...new Set(normalized.map((line) => line.serviceId))];
  const services = await prisma.layanan.findMany({ where: { id: { in: ids }, isAktif: true } });
  if (services.length !== ids.length) throw new Error('Ada layanan yang sudah tidak tersedia.');
  const byId = new Map(services.map((service) => [service.id, service]));
  const details = normalized.map((line) => {
    const service = byId.get(line.serviceId)!;
    const subtotal = calculatePrintPrice(service.hargaDasar, service.satuan, line.paper, line.color, line.sides, line.binding, line.pages, line.copies);
    return { ...line, layananId: service.id, namaLayanan: service.namaLayanan, hargaSatuan: service.hargaDasar, subtotal };
  });
  const subtotal = details.reduce((sum, item) => sum + item.subtotal, 0);
  if (subtotal < 1 || subtotal > 100_000_000) throw new Error('Total pesanan di luar batas yang diizinkan.');
  let discount = 0;
  let promoCode: string | null = null;
  let promoDescription: string | null = null;
  const normalizedCode = code.trim().toUpperCase();
  if (normalizedCode) {
    const promo = await prisma.promo.findUnique({ where: { kodePromo: normalizedCode } });
    if (!promo || !promo.isAktif) throw new Error('Kode promo tidak ditemukan atau sudah tidak aktif.');
    if (subtotal < promo.minBelanja) throw new Error(`Promo berlaku untuk belanja minimal Rp${promo.minBelanja.toLocaleString('id-ID')}.`);
    discount = promo.tipeDiskon === 'persen' ? Math.floor(subtotal * promo.nilaiDiskon / 100) : promo.nilaiDiskon;
    discount = Math.min(subtotal, discount);
    promoCode = promo.kodePromo;
    promoDescription = promo.deskripsi;
  }
  const shipping = delivery === 'Kirim ke alamat' ? 10000 : 0;
  return { details, subtotal, discount, shipping, total: subtotal - discount + shipping, promoCode, promoDescription };
}
