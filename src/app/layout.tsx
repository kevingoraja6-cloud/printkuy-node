import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { CartProvider } from '@/components/CartProvider';
export const metadata: Metadata = { title: 'PrintKuy — Cetak Dokumen & Foto Online', description: 'Pesan cetak dokumen, foto, jilid, dan poster secara online dengan harga transparan.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="id"><body><CartProvider><Navbar/><main className="page-main">{children}</main><Footer/></CartProvider></body></html>; }
