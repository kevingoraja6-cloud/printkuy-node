import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { rupiah } from '@/lib/services';
import { PaymentStatusControl, WorkStatusControl } from '@/components/AdminOrderControls';

export const dynamic = 'force-dynamic';
type SearchParams = Promise<{ metode?:string }>;

export default async function AdminPage({ searchParams }: { searchParams:SearchParams }) {
  const user = await getSession();
  if (!user) redirect('/login?notice=admin-required&next=%2Fadmin');
  if (user.role !== 'admin') redirect('/');
  const params = await searchParams;
  const filter = ['Midtrans','COD'].includes(params.metode || '') ? params.metode! : '';
  const where = filter === 'Midtrans' ? { metodeBayar:{ contains:'Midtrans' } } : filter === 'COD' ? { metodeBayar:{ in:['Bayar di Tempat','COD'] } } : {};
  const [orders,totalOrders,paid,waiting,processing,completed] = await Promise.all([
    prisma.pesanan.findMany({ where, include:{ detail:true }, orderBy:{ tanggalPesan:'desc' }, take:150 }),
    prisma.pesanan.count(),
    prisma.pesanan.aggregate({ where:{ statusBayar:'Lunas' }, _sum:{ totalBayar:true } }),
    prisma.pesanan.count({ where:{ statusBayar:'Menunggu_Pembayaran' } }),
    prisma.pesanan.count({ where:{ statusPesanan:{ in:['Sedang_dicetak','Pemeriksaan_kualitas'] } } }),
    prisma.pesanan.count({ where:{ statusPesanan:'Selesai' } }),
  ]);
  const paymentLabel = (status:string) => status==='Lunas'?'Lunas':status==='Ditolak'?'Dibatalkan':status==='Menunggu_Verifikasi'?'Menunggu Verifikasi':'Menunggu Pembayaran';
  const workLabel = (status:string) => ({ Pesanan_diterima:'Pesanan diterima', Dibatalkan:'Dibatalkan', Sedang_dicetak:'Sedang dicetak', Pemeriksaan_kualitas:'Pemeriksaan kualitas', Siap_diambil_dikirim:'Siap diambil / dikirim', Selesai:'Selesai' } as Record<string,string>)[status] || status;
  return <div className="container"><span className="eyebrow">Ruang operasional</span><h1 className="page-title">Dashboard Admin</h1><p className="lead">Selamat datang, {user.namaLengkap}. Kelola pembayaran dan progres setiap pesanan.</p>
    <div className="admin-stats"><article className="stat"><span>Total pesanan</span><strong>{totalOrders}</strong></article><article className="stat"><span>Omzet terverifikasi</span><strong>{rupiah(paid._sum.totalBayar||0)}</strong></article><article className="stat"><span>Menunggu pembayaran</span><strong>{waiting}</strong></article><article className="stat"><span>Sedang diproses</span><strong>{processing}</strong></article><article className="stat"><span>Pesanan selesai</span><strong>{completed}</strong></article></div>
    <form method="get" className="field" style={{maxWidth:260}}><label htmlFor="metode">Filter metode pembayaran</label><select id="metode" name="metode" defaultValue={filter} onChange={event=>event.currentTarget.form?.requestSubmit()}><option value="">Semua</option><option value="Midtrans">Midtrans</option><option value="COD">COD</option></select></form>
    <div className="table-wrap"><table><thead><tr><th>Pesanan</th><th>Pelanggan</th><th>Metode</th><th>Total</th><th>Status pembayaran</th><th>Status pengerjaan</th><th>Dokumen</th></tr></thead><tbody>{orders.map(order=>{const isMidtrans=order.metodeBayar.toLowerCase().includes('midtrans');const isCod=!isMidtrans;return <tr key={order.id}><td><b>{order.kodePesanan}</b><br/><small>{order.tanggalPesan.toLocaleString('id-ID')}</small></td><td>{order.namaPenerima}<br/><small>{order.noWhatsApp}</small></td><td><span className={`status-pill ${isCod?'cod-badge':'midtrans-badge'}`}>{isCod?'COD · Tunai':'Midtrans'}{order.paymentType?` · ${order.paymentType.replaceAll('_',' ')}`:''}</span></td><td>{rupiah(order.totalBayar)}</td><td><PaymentStatusControl code={order.kodePesanan} value={order.statusPembayaran==='Bayar di Tempat (COD)'&&isCod?'Bayar di Tempat (COD)':paymentLabel(order.statusBayar)} isCod={isCod}/></td><td><WorkStatusControl code={order.kodePesanan} value={workLabel(order.statusPesanan)}/></td><td>{order.detail.map((line,index)=>line.filePath?<a key={`${line.id}-${index}`} className="text-link" style={{display:'block'}} href={`/api/admin/files?pathname=${encodeURIComponent(line.filePath)}`}>{line.namaFile}</a>:<span key={line.id}>{line.namaFile}</span>)}</td></tr>;})}{!orders.length&&<tr><td colSpan={7} className="empty-state">Belum ada pesanan untuk filter ini.</td></tr>}</tbody></table></div>
  </div>;
}
