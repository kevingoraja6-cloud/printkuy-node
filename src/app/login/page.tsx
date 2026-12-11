import AuthForm from '@/components/AuthForm';

type SearchParams = Promise<{ notice?: string; next?: string }>;
export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const requestedNext = params.next || '/';
  const nextPath = requestedNext.startsWith('/') && !requestedNext.startsWith('//') ? requestedNext : '/';
  const notice = params.notice === 'login-required'
    ? 'Silakan masuk terlebih dahulu untuk melanjutkan checkout. Setelah masuk, Anda akan kembali ke checkout.'
    : params.notice === 'admin-required'
      ? 'Masuk menggunakan akun administrator untuk membuka Admin Panel.'
      : '';
  return <AuthForm kind="login" nextPath={nextPath} notice={notice}/>;
}
