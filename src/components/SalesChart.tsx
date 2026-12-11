'use client';

import { useState } from 'react';
import { saveAs } from 'file-saver';
import {
  Document,
  HeadingLevel,
  PageOrientation,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';

export type SalesChartPoint = {
  date: string;
  label: string;
  total: number;
  orders: number;
};

export type SalesAuditSummary = {
  totalOrders: number;
  paidOrders: number;
  processedOrCompletedOrders: number;
  totalRevenue: number;
};

export type SalesAuditTransaction = {
  kodePesanan: string;
  tanggal: string;
  pelanggan: string;
  metodeBayar: string;
  statusBayar: string;
  total: number;
};

const currency = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

function createTable(headers: string[], rows: string[][]) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headers, ...rows].map((row, rowIndex) => new TableRow({
      children: row.map((value) => new TableCell({
        verticalAlign: VerticalAlign.CENTER,
        margins: { top: 90, bottom: 90, left: 100, right: 100 },
        children: [new Paragraph({ children: [new TextRun({ text: value, bold: rowIndex === 0 })] })],
      })),
    })),
  });
}

export default function SalesChart({
  data,
  summary,
  transactions,
  adminName,
}: {
  data: SalesChartPoint[];
  summary: SalesAuditSummary;
  transactions: SalesAuditTransaction[];
  adminName: string;
}) {
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const maxTotal = Math.max(0, ...data.map((point) => point.total));
  const scale = maxTotal || 1;
  const hasSales = data.some((point) => point.orders > 0);
  const chartTop = 28;
  const chartBottom = 176;
  const chartHeight = chartBottom - chartTop;
  const cellWidth = 720 / Math.max(data.length, 1);

  async function exportAuditReport() {
    setExporting(true);
    setExportError('');
    try {
      const issuedAt = new Date();
      const issuedLabel = issuedAt.toLocaleString('id-ID', {
        timeZone: 'Asia/Jakarta',
        dateStyle: 'long',
        timeStyle: 'short',
      });
      const dateForFilename = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(issuedAt);
      const dailyTotal = data.reduce((sum, point) => sum + point.total, 0);
      const dailyOrders = data.reduce((sum, point) => sum + point.orders, 0);
      const dailyRows = data.map((point) => [point.date, point.label, String(point.orders), currency.format(point.total)]);
      dailyRows.push(['TOTAL', '7 hari', String(dailyOrders), currency.format(dailyTotal)]);
      const transactionRows = transactions.length
        ? transactions.map((transaction, index) => [
          String(index + 1),
          transaction.kodePesanan,
          new Date(transaction.tanggal).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
          transaction.pelanggan,
          transaction.metodeBayar,
          transaction.statusBayar,
          currency.format(transaction.total),
        ])
        : [['—', 'Belum ada transaksi', '—', '—', '—', '—', currency.format(0)]];

      const report = new Document({
        sections: [{
          properties: { page: { size: { orientation: PageOrientation.LANDSCAPE } } },
          children: [
            new Paragraph({ children: [new TextRun({ text: 'PrintKuy', bold: true, color: '0F766E', size: 30 })] }),
            new Paragraph({ text: 'Laporan Audit Penjualan', heading: HeadingLevel.TITLE }),
            new Paragraph({ children: [new TextRun({ text: `Dicetak: ${issuedLabel}` })] }),
            new Paragraph({ children: [new TextRun({ text: `Auditor/Admin: ${adminName}` })] }),
            new Paragraph({ text: 'Ringkasan Metrik', heading: HeadingLevel.HEADING_1 }),
            createTable(['Metrik', 'Nilai'], [
              ['Total Pesanan', String(summary.totalOrders)],
              ['Pesanan Lunas', String(summary.paidOrders)],
              ['Pesanan Diproses/Selesai', String(summary.processedOrCompletedOrders)],
              ['Total Omzet', currency.format(summary.totalRevenue)],
            ]),
            new Paragraph({ text: 'Rekapitulasi Penjualan Harian', heading: HeadingLevel.HEADING_1 }),
            createTable(['Tanggal', 'Hari', 'Jumlah Pesanan', 'Omzet'], dailyRows),
            new Paragraph({ text: 'Rincian Transaksi untuk Audit', heading: HeadingLevel.HEADING_1 }),
            createTable(['No', 'Kode Pesanan', 'Tanggal', 'Pelanggan', 'Metode Bayar', 'Status Pembayaran', 'Nominal'], transactionRows),
            new Paragraph({ text: 'Pengesahan', heading: HeadingLevel.HEADING_1 }),
            new Paragraph({ text: 'Diperiksa dan disahkan oleh,' }),
            new Paragraph({ text: '\n\n\n' }),
            new Paragraph({ children: [new TextRun({ text: adminName, bold: true })] }),
            new Paragraph({ text: 'Auditor/Admin PrintKuy' }),
          ],
        }],
      });

      const blob = await Packer.toBlob(report);
      saveAs(blob, `Laporan-Audit-Penjualan-PrintKuy-${dateForFilename}.docx`);
    } catch (error) {
      console.error('audit report export failed', error);
      setExportError('Laporan audit gagal dibuat. Silakan coba kembali.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="panel sales-chart" aria-labelledby="sales-chart-title">
      <div className="sales-chart-heading">
        <div>
          <h2 id="sales-chart-title">Penjualan 7 Hari Terakhir</h2>
          <p>Transaksi lunas, terverifikasi, atau selesai</p>
        </div>
        <div className="sales-chart-actions">
          <strong>{currency.format(data.reduce((sum, point) => sum + point.total, 0))}</strong>
          <button type="button" className="button secondary sales-chart-export" onClick={() => void exportAuditReport()} disabled={exporting}>
            {exporting ? 'Menyiapkan laporan…' : 'Rekap Audit (.docx)'}
          </button>
        </div>
      </div>
      {exportError && <p className="sales-chart-empty" role="alert">{exportError}</p>}
      {!hasSales && <p className="sales-chart-empty">Belum ada transaksi terverifikasi. Grafik ditampilkan dengan nilai Rp0.</p>}
      <svg className="sales-chart-svg" viewBox="0 0 720 220" role="img" aria-label="Grafik penjualan tujuh hari terakhir">
        {[0, 1, 2, 3].map((step) => {
          const y = chartTop + (chartHeight / 3) * step;
          return <line key={step} className="sales-chart-grid" x1="20" x2="700" y1={y} y2={y} />;
        })}
        {data.map((point, index) => {
          const barHeight = point.total === 0 ? 2 : Math.max(4, (point.total / scale) * chartHeight);
          const x = index * cellWidth + (cellWidth - 38) / 2;
          const y = chartBottom - barHeight;
          return (
            <g key={point.date}>
              <title>{`${point.label}: ${currency.format(point.total)} (${point.orders} pesanan)`}</title>
              <rect className={point.total === 0 ? 'sales-chart-bar is-empty' : 'sales-chart-bar'} x={x} y={y} width="38" height={barHeight} rx="6" />
              <text className="sales-chart-label" x={index * cellWidth + cellWidth / 2} y="204" textAnchor="middle">{point.label}</text>
            </g>
          );
        })}
      </svg>
    </section>
  );
}
