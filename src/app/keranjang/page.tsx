'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { rupiah } from '@/lib/services';
import { useCart } from '@/components/CartProvider';

export default function KeranjangPage() {
  const { items, remove } = useCart();
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(false);
  const [notice, setNotice] = useState('');
  const total = items.reduce((sum, item) => sum + item.price, 0);

  async function proceedToCheckout() {
    setCheckingSession(true);
    setNotice('');
    try {
      const response = await fetch('/api/auth/me', { cache: 'no-store' });
      if (response.status === 401) {
        router.push('/login?notice=login-required&next=%2Fcheckout');
        return;
      }
      if (!response.ok) {
        setNotice('Sesi belum dapat diperiksa. Coba beberapa saat lagi.');
        return;
      }
      router.push('/checkout');
    } catch {
      setNotice('Tidak dapat menghubungi server. Coba lagi.');
    } finally {
      setCheckingSession(false);
    }
  }

  return <div className="container">
    <span className="eyebrow">Ringkasan</span>
    <h1 className="page-title">Keranjang cetak</h1>
    {!items.length ? <section className="panel empty-state"><p>Keranjang Anda masih kosong.</p><Link className="button" href="/layanan">Pilih layanan</Link></section> : <div className="panel">
      {items.map(item => <article key={item.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 20, padding: '17px 0', borderBottom: '1px solid #e2e8f0' }}>
        <div><b>{item.name}</b><p style={{ color: '#64748b', fontSize: 13 }}>{item.paper} · {item.color} · {item.sides} · {item.pages} halaman × {item.copies} · {item.binding}</p></div>
        <div style={{ textAlign: 'right' }}><b>{rupiah(item.price)}</b><br/><button onClick={() => remove(item.id)} style={{ border: 0, background: 'none', color: '#b91c1c', padding: '8px 0' }}>Hapus</button></div>
      </article>)}
      <div className="price-total"><span>Total sementara</span><strong>{rupiah(total)}</strong></div>
      <p className="lead" style={{ fontSize: 13 }}>Langkah berikutnya, lengkapi data penerima di halaman checkout.</p>
      {notice && <p className="notice" role="alert">{notice}</p>}
      <button className="button" onClick={proceedToCheckout} disabled={checkingSession}>{checkingSession ? 'Memeriksa sesi…' : 'Lanjut ke checkout'}</button>
    </div>}
  </div>;
}
