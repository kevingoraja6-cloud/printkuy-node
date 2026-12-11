import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { getSession } from '@/lib/auth';

const allowedTypes = new Set(['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','image/jpeg','image/png']);
const allowedExtensions = new Set(['pdf','doc','docx','jpg','jpeg','png']);
const maxSize = 20 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || '';
    if (contentType.includes('multipart/form-data')) {
      const user = await getSession();
      if (!user) return NextResponse.json({ error: 'Masuk terlebih dahulu untuk mengunggah dokumen.' }, { status: 401 });
      if (process.env.NODE_ENV === 'production') return NextResponse.json({ error: 'Upload lokal hanya tersedia saat development. Periksa konfigurasi penyimpanan cloud.' }, { status: 503 });
      const form = await request.formData();
      const file = form.get('file');
      if (!(file instanceof File)) return NextResponse.json({ error: 'Pilih dokumen yang akan diunggah.' }, { status: 400 });
      const extension = file.name.split('.').pop()?.toLowerCase() || '';
      if (!allowedExtensions.has(extension) || !allowedTypes.has(file.type) || file.size < 1 || file.size > maxSize) return NextResponse.json({ error: 'Jenis file tidak didukung atau ukuran melebihi 20 MB.' }, { status: 400 });
      const filename = file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(-100) || `dokumen.${extension}`;
      const storedName = `${user.id}-${randomUUID()}-${filename}`;
      const uploadDirectory = path.join(process.cwd(), 'public', 'uploads');
      await mkdir(uploadDirectory, { recursive: true });
      await writeFile(path.join(uploadDirectory, storedName), Buffer.from(await file.arrayBuffer()), { flag: 'wx' });
      return NextResponse.json({ pathname: `local/uploads/${storedName}`, filename: file.name, storage: 'local' });
    }
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return NextResponse.json({ error: 'Penyimpanan upload belum dikonfigurasi. Tambahkan BLOB_READ_WRITE_TOKEN di lingkungan deployment.' }, { status: 503 });
    }
    const body = await request.json() as HandleUploadBody;
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const user = await getSession();
        if (!user) throw new Error('Masuk terlebih dahulu untuk mengunggah dokumen.');
        const details = JSON.parse(clientPayload || '{}') as { contentType?: string; size?: number; extension?: string };
        const parts = pathname.split('/');
        const extension = parts[1]?.split('.').pop()?.toLowerCase() || '';
        if (parts.length !== 2 || parts[0] !== String(user.id) || !allowedTypes.has(details.contentType || '') || !allowedExtensions.has(extension) || Number(details.size) < 1 || Number(details.size) > maxSize) {
          throw new Error('Jenis file tidak didukung, ukuran melebihi 20 MB, atau nama file tidak valid.');
        }
        return {
          allowedContentTypes: [...allowedTypes],
          maximumSizeInBytes: maxSize,
          addRandomSuffix: false,
          tokenPayload: JSON.stringify({ userId: user.id }),
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        const payload = JSON.parse(tokenPayload || '{}') as { userId?: number };
        if (!payload.userId || !blob.pathname.startsWith(`${payload.userId}/`)) throw new Error('File upload tidak cocok dengan pemilik sesi.');
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Upload dokumen gagal.' }, { status: 400 });
  }
}
