'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useCart } from './CartProvider';
type SessionUser = { namaLengkap: string; role: string };
const links = [['/', 'Beranda'], ['/layanan', 'Layanan'], ['/#cara-kerja', 'Cara Kerja'], ['/cek-pesanan', 'Cek Pesanan']];
export default function Navbar() {
  const path = usePathname(); const { count } = useCart(); const [user, setUser] = useState<SessionUser | null>(null); const [open, setOpen] = useState(false);
  useEffect(() => { fetch('/api/auth/me').then((r) => r.ok ? r.json() : null).then((data) => setUser(data?.user ?? null)).catch(() => {}); }, []);
  async function logout() { await fetch('/api/auth/logout', { method: 'POST' }); setUser(null); location.href = '/'; }
  return <header className="site-header"><div className="nav-wrap">
    <Link href="/" className="brand"><span className="brand-icon" aria-hidden="true">▤</span><span><b>Print<span>Kuy</span></b><small>CETAK ONLINE</small></span></Link>
    <nav className={`main-nav ${open ? 'is-open' : ''}`}>{links.map(([href, label]) => <Link key={href} href={href} onClick={() => setOpen(false)} className={(path === href || (href === '/layanan' && path.startsWith('/layanan'))) ? 'active' : ''}>{label}</Link>)}{user?.role === 'admin' && <Link href="/admin" className="admin-link">Admin Panel</Link>}
      <div className="mobile-auth">{user ? <><span>{user.namaLengkap}</span><button onClick={logout}>Keluar</button></> : <><Link href="/login">Masuk</Link><Link href="/daftar" className="pill-dark">Daftar</Link></>}</div>
    </nav>
    <div className="nav-actions">{user ? <div className="auth-pair"><span className="account-pill"><i/> <span>{user.namaLengkap}</span></span><button className="pill-dark" onClick={logout}>Keluar</button></div> : <><Link className="pill-light" href="/login">Masuk</Link><Link className="pill-dark signup-link" href="/daftar">Daftar</Link></>}
      <Link className="cart-link" href="/keranjang" aria-label={`Keranjang, ${count} item`}><span>🛒</span><span className="cart-label">Keranjang</span><b className={count ? 'has-items' : ''}>{count}</b></Link>
      <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label="Buka menu navigasi">☰</button>
    </div>
  </div></header>;
}
