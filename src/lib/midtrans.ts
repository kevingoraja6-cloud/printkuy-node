import midtransClient from 'midtrans-client';

const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
const clientKey = process.env.MIDTRANS_CLIENT_KEY || process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || '';

function requireCredentials() {
  if (!serverKey || !clientKey) throw new Error('MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY belum dikonfigurasi.');
}

export function getSnap() {
  requireCredentials();
  return new midtransClient.Snap({ isProduction: false, serverKey, clientKey });
}

export function getCoreApi() {
  requireCredentials();
  return new midtransClient.CoreApi({ isProduction: false, serverKey, clientKey });
}
