'use client';

import { useState } from 'react';

const workStatuses = ['Pesanan diterima','Sedang dicetak','Pemeriksaan kualitas','Siap diambil / dikirim','Selesai','Dibatalkan'];
const payStatuses = ['Menunggu Pembayaran','Bayar di Tempat (COD)','Lunas','Dibatalkan'];

function StatusField({ code, initial, field, options }: { code:string; initial:string; field:'statusPesanan'|'statusPembayaran'; options:string[] }) {
  const [value,setValue]=useState(initial);
  const [error,setError]=useState('');
  async function update(next:string) {
    setError('');
    try {
      const response=await fetch('/api/admin/orders',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({kodePesanan:code,[field]:next})});
      if(response.ok)setValue(next);else{const body=await response.json().catch(()=>({}));setError(body.error||'Perubahan gagal disimpan.');}
    } catch { setError('Server tidak dapat dihubungi. Perubahan belum tersimpan.'); }
  }
  return <div><select className={value==='Dibatalkan'?'cancelled-status':''} aria-label={field==='statusPesanan'?'Status pengerjaan':'Status pembayaran'} value={value} onChange={event=>void update(event.target.value)}>{options.map(option=><option key={option}>{option}</option>)}</select>{error&&<small role="alert">{error}</small>}</div>;
}

export function WorkStatusControl({code,value}:{code:string;value:string}) { return <StatusField code={code} initial={value} field="statusPesanan" options={workStatuses}/>; }
export function PaymentStatusControl({code,value,isCod}:{code:string;value:string;isCod:boolean}) { return <StatusField code={code} initial={value} field="statusPembayaran" options={isCod?payStatuses:payStatuses.filter(status=>status!=='Bayar di Tempat (COD)')}/>; }
