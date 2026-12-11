'use client';

export type SalesChartPoint = {
  date: string;
  label: string;
  total: number;
  orders: number;
};

const currency = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export default function SalesChart({ data }: { data: SalesChartPoint[] }) {
  const maxTotal = Math.max(0, ...data.map((point) => point.total));
  const scale = maxTotal || 1;
  const hasSales = data.some((point) => point.orders > 0);
  const chartTop = 28;
  const chartBottom = 176;
  const chartHeight = chartBottom - chartTop;
  const cellWidth = 720 / Math.max(data.length, 1);

  return (
    <section className="panel sales-chart" aria-labelledby="sales-chart-title">
      <div className="sales-chart-heading">
        <div>
          <h2 id="sales-chart-title">Penjualan 7 Hari Terakhir</h2>
          <p>Transaksi lunas, terverifikasi, atau selesai</p>
        </div>
        <strong>{currency.format(data.reduce((sum, point) => sum + point.total, 0))}</strong>
      </div>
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
