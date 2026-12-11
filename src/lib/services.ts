export const services = [
  { id: 1, name: 'Cetak Dokumen Express', category: 'Dokumen', description: 'Cetak makalah, skripsi, laporan, dan modul kuliah dengan hasil tajam di kertas HVS 70gsm–100gsm.', base: 500, unit: 'halaman', icon: '▤', featured: true },
  { id: 2, name: 'Jilid & Finishing Skripsi', category: 'Jilid', description: 'Layanan jilid spiral kawat, softcover laminasi doff/glossy, hingga hardcover rapi siap presentasi.', base: 5000, unit: 'dokumen', icon: '▣', featured: true },
  { id: 3, name: 'Cetak Foto Studio 300 DPI', category: 'Foto', description: 'Cetak foto resolusi tinggi warna akurat menggunakan kertas foto glossy premium tahan air.', base: 3500, unit: 'lembar', icon: '▧', featured: true },
  { id: 4, name: 'Laminasi Poster & Dokumen A3+', category: 'Laminasi', description: 'Laminasi poster acara, dokumen, dan materi promosi agar lebih awet dengan hasil rapi.', base: 2500, unit: 'lembar', icon: '◇', featured: false },
];

export const rupiah = (value: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);

export function calculatePrintPrice(base: number, unit: string, paper: string, color: string, sides: string, binding: string, pages: number, copies: number) {
  const perPage = base + (paper === 'A3' ? 1000 : paper === 'F4' ? 200 : 0) + (color === 'Berwarna' ? 1000 : 0) + (sides === 'Dua Sisi' ? 250 : 0);
  const bindingCost = binding === 'Tanpa Jilid' ? 0 : binding === 'Jilid Spiral' ? 5000 : 12000;
  return (unit === 'halaman' ? perPage * pages : base) * copies + bindingCost * copies;
}
