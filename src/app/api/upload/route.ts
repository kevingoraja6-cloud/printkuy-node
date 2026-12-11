import { put } from '@vercel/blob';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

const allowedTypes = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
]);
const allowedExtensions = new Set(['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png']);
const maxSize = 20 * 1024 * 1024;

function sanitizeFilename(filename: string, extension: string) {
  const basename = filename.split(/[\\/]/).pop() || '';
  const cleaned = basename
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9.-]/g, '_')
    .replace(/\.{2,}/g, '.')
    .replace(/^\.+/, '')
    .slice(-100);

  return cleaned || `dokumen.${extension}`;
}

export async function POST(request: Request) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: 'Masuk terlebih dahulu untuk mengunggah dokumen.' }, { status: 401 });
    }

    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Pilih dokumen yang akan diunggah.' }, { status: 400 });
    }

    const originalFilename = file.name.split(/[\\/]/).pop() || file.name;
    const extension = originalFilename.split('.').pop()?.toLowerCase() || '';
    if (!allowedExtensions.has(extension) || !allowedTypes.has(file.type) || file.size < 1 || file.size > maxSize) {
      return NextResponse.json({ error: 'Jenis file tidak didukung atau ukuran melebihi 20 MB.' }, { status: 400 });
    }

    const filename = sanitizeFilename(originalFilename, extension);
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (token) {
      const blob = await put(`${user.id}/${randomUUID()}-${filename}`, file, {
        access: 'public',
        addRandomSuffix: false,
        contentType: file.type,
        token,
      });

      return NextResponse.json({ pathname: blob.pathname, url: blob.url, filename: originalFilename });
    }

    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: 'Penyimpanan upload belum dikonfigurasi. Tambahkan BLOB_READ_WRITE_TOKEN.' }, { status: 503 });
    }

    const storedName = `${user.id}-${randomUUID()}-${filename}`;
    const uploadDirectory = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadDirectory, { recursive: true });
    await writeFile(path.join(uploadDirectory, storedName), Buffer.from(await file.arrayBuffer()), { flag: 'wx' });

    return NextResponse.json({
      pathname: `local/uploads/${storedName}`,
      url: `/uploads/${storedName}`,
      filename: originalFilename,
    });
  } catch (error) {
    console.error('document upload failed', error);
    return NextResponse.json({ error: 'Dokumen gagal diunggah. Periksa koneksi lalu coba kembali.' }, { status: 500 });
  }
}
