import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { services, rupiah } from '@/lib/services';

export const dynamic = 'force-dynamic';

const fallbackReviews = [
  { name: 'Nadia P.', rating: 5, comment: 'Hasil cetak rapi, harganya jelas, dan pesanan mudah dilacak.' },
  { name: 'Rizky A.', rating: 5, comment: 'Proses pesan skripsi praktis. Dokumen selesai sesuai estimasi.' },
  { name: 'Dewi S.', rating: 5, comment: 'Bisa pesan dari rumah dan memilih ambil di outlet. Sangat membantu.' },
];

export default async function HomePage() {
  let reviews: { name: string; rating: number; comment: string }[] = fallbackReviews;
  try {
    const storedReviews = await prisma.ulasan.findMany({
      where: { rating: { gte: 4 } },
      include: { user: { select: { namaLengkap: true } } },
      orderBy: [{ rating: 'desc' }, { createdAt: 'desc' }],
      take: 3,
    });
    if (storedReviews.length) {
      reviews = storedReviews.map((review) => ({
        name: review.user.namaLengkap,
        rating: review.rating,
        comment: review.komentar,
      }));
    }
  } catch {
    // Keep the landing page available when the database is not configured yet.
  }

  return <>
    <section className="container hero"><div><span className="eyebrow">Percetakan online terpercaya di Medan</span><h1>Cetak lebih mudah,<br/><em>hasil lebih rapi.</em></h1><p>Pesan cetak dokumen, foto, jilid, dan kebutuhan promosi secara online. Harga transparan, kualitas terjaga, pesanan bisa dilacak.</p><div className="hero-actions"><Link className="button" href="/layanan">Mulai Pesan Cetak →</Link><Link className="button secondary" href="/cek-pesanan">Cek Pesanan</Link></div><div className="feature-strip"><span>✓ Harga transparan</span><span>✓ Pratinjau &amp; kalkulasi</span><span>✓ Antar atau ambil</span></div></div><div className="hero-art" aria-label="Ilustrasi dokumen siap dicetak"><div className="paper-stack"><span/><span/><span/><span/><span/></div></div></section>
    <section className="container" style={{paddingTop:20}}><div className="section-heading"><div><span className="eyebrow">Pilihan populer</span><h2>Layanan untuk setiap kebutuhan</h2></div><Link className="button secondary" href="/layanan">Lihat semua layanan</Link></div><div className="service-grid">{services.map((service) => <article className="service-card" key={service.id}><span className="service-icon">{service.icon}</span><h3>{service.name}</h3><p>{service.description}</p><span className="price">Mulai {rupiah(service.base)} / {service.unit}</span></article>)}</div></section>
    <section className="container home-reviews"><div className="section-heading"><div><span className="eyebrow">Cerita pelanggan</span><h2>Dipercaya untuk hasil cetak yang rapi</h2></div></div><div className="review-grid">{reviews.map((review, index) => <article className="review-card" key={`${review.name}-${index}`}><div className="review-stars" aria-label={`Rating ${review.rating} dari 5`}>{'★'.repeat(review.rating)}<span>{'★'.repeat(5-review.rating)}</span></div><p>“{review.comment}”</p><b>{review.name}</b></article>)}</div></section>
    <section className="container" id="cara-kerja" style={{paddingTop:25}}><span className="eyebrow">Pesan dalam tiga langkah</span><h2 className="page-title">Cara kerja PrintKuy</h2><div className="steps"><article className="step"><b>LANGKAH 01</b><h3>Pilih layanan &amp; unggah</h3><p>Tentukan kebutuhan cetak dan siapkan detail dokumen Anda.</p></article><article className="step"><b>LANGKAH 02</b><h3>Cek harga otomatis</h3><p>Atur ukuran, warna, sisi cetak, jilid, halaman, serta jumlah rangkap.</p></article><article className="step"><b>LANGKAH 03</b><h3>Bayar dan terima</h3><p>Pilih ambil di outlet atau kirim ke alamat. Pantau progres pesanan Anda.</p></article></div></section>
  </>;
}
