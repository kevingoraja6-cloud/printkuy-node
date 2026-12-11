'use client';

export default function AdminPaymentFilter({ value }: { value: string }) {
  return (
    <form method="get" className="field" style={{ maxWidth: 260 }}>
      <label htmlFor="metode">Filter metode pembayaran</label>
      <select
        id="metode"
        name="metode"
        defaultValue={value}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      >
        <option value="">Semua</option>
        <option value="Midtrans">Midtrans</option>
        <option value="COD">COD</option>
      </select>
    </form>
  );
}
