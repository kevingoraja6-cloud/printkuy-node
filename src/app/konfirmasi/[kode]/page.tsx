import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { rupiah } from '@/lib/services';
import ConfirmationActions from './ConfirmationActions';

export const dynamic = 'force-dynamic';
export default async function ConfirmationPage({ params }: { params:Promise<{kode:string}> }) {
  const {kode}=await params;
  const order=await prisma.pesanan.findUnique({where:{kodePesanan:kode},include:{detail:true}});
  if(!order)notFound();
  const isMidtrans=order.metodeBayar.toLowerCase().includes('midtrans');
  const isCancelled=order.statusPesanan==='Dibatalkan';
  return <div className="container" style={{maxWidth:850}}><section className="panel invoice-panel"><span className="eyebrow">Invoice PrintKuy</span><h1>{order.kodePesanan}</h1><p className="lead" style={{fontSize:13}}>Tanggal pesanan: {order.tanggalPesan.toLocaleString('id-ID')}</p>{isCancelled&&<p><span className="status-pill cancelled-badge">Dibatalkan</span></p>}<div className="invoice-summary"><div><small>Nama penerima</small><b>{order.namaPenerima}</b></div><div><small>Metode penerimaan</small><b>{order.metodeTerima==='Ambil_di_tempat'?'Ambil di tempat':'Kirim ke alamat'}</b></div><div><small>Metode pembayaran</small><b>{isMidtrans?'Midtrans Snap':'COD · Bayar di Tempat'}</b></div></div>{order.alamatKirim&&<p className="notice">Alamat pengiriman: {order.alamatKirim}</p>}<div className="invoice-lines">{order.detail.map((line,index)=><div key={`${line.id}-${index}`}><div><b>{line.namaFile}</b><small>{line.ukuranKertas} · {line.warnaCetak} · {line.sisiCetak} · {line.jilid} · {line.jumlahHalaman} halaman × {line.jumlahRangkap}</small></div><strong>{rupiah(line.subtotal)}</strong></div>)}</div><div className="invoice-totals"><p><span>Subtotal cetak</span><b>{rupiah(order.subtotal)}</b></p>{order.diskon>0&&<p><span>Diskon promo {order.kodePromo&&`(${order.kodePromo})`}</span><b>−{rupiah(order.diskon)}</b></p>}<p><span>Ongkos kirim</span><b>{order.ongkir?rupiah(order.ongkir):'Gratis'}</b></p><p className="grand-total"><span>Total bayar</span><b>{rupiah(order.totalBayar)}</b></p></div><ConfirmationActions kodePesanan={order.kodePesanan} isMidtrans={isMidtrans} snapToken={order.snapToken} statusAwal={isCancelled?'Dibatalkan':order.statusBayar==='Lunas'?'Lunas':order.statusBayar==='Ditolak'?'Ditolak':order.statusPembayaran}/></section></div>;
}
