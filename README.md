# PrintKuy Next.js

Startup percetakan online berbasis Next.js App Router, Prisma, MySQL, dan Midtrans Sandbox.

## Menjalankan lokal

1. Salin `.env.example` ke `.env`, lalu isi `DATABASE_URL`, `JWT_SECRET` (minimal 32 karakter), kredensial Midtrans Sandbox, dan `BLOB_READ_WRITE_TOKEN` bila ingin menguji upload Blob. `NEXT_PUBLIC_BASE_URL` dapat diisi untuk menentukan URL callback; bila kosong, aplikasi memakai origin request.
2. Instal dependensi dan generate Prisma Client: `npm install` lalu `npx prisma generate`.
3. Siapkan database MySQL yang dapat dijangkau aplikasi dan terapkan skema dengan `npx prisma db push`.
4. Jalankan `npm run dev`.

Tanpa `BLOB_READ_WRITE_TOKEN`, upload lokal tersedia saat `next dev` melalui `public/uploads/`. Di lingkungan production upload membutuhkan Vercel Blob; endpoint mengembalikan `503` yang jelas jika token belum diatur, karena filesystem function Vercel bersifat sementara/read-only.

## Deployment ke Vercel

Tambahkan environment variables berikut pada project Vercel:

- `DATABASE_URL`: URL database MySQL production yang menerima koneksi dari Vercel.
- `JWT_SECRET`: rahasia acak kuat, minimal 32 karakter.
- `MIDTRANS_SERVER_KEY` dan `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`: kredensial Sandbox untuk demo. Ganti dengan kredensial Production hanya saat akun dan konfigurasi Midtrans siap.
- `BLOB_READ_WRITE_TOKEN`: token Vercel Blob private store untuk upload dokumen.
- `NEXT_PUBLIC_BASE_URL`: opsional; atur ke URL deployment tetap jika callback Midtrans perlu memakai domain khusus. Tanpa nilai ini, callback dibuat dari origin request.

Jalankan `npx prisma db push` terhadap database production sebelum menerima traffic pertama, karena repository ini belum memakai folder migration Prisma. Atur URL notifikasi Midtrans ke `https://<domain-deployment>/api/midtrans/notification`. Build Vercel memakai `npm run build` dan lifecycle `postinstall` menjalankan `prisma generate`.

Fitur yang tersedia mencakup katalog dan keranjang, checkout harga server-side, Midtrans Snap Sandbox dan COD, invoice, pelacakan pesanan, pembatalan, konfirmasi penerimaan, ulasan, serta dashboard admin berbasis role.

## Catatan keamanan

Pemulihan kata sandi saat ini hanya mencocokkan email dan nomor WhatsApp sebelum mengganti kata sandi; belum ada OTP atau tautan verifikasi. Sebelum membuka fitur ini untuk pengguna publik, tambahkan verifikasi kepemilikan melalui email/SMS/WhatsApp dan rate limiting. Jangan menganggap kombinasi email dan nomor telepon saja sebagai verifikasi identitas yang memadai.
