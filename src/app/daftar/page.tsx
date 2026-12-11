import AuthForm from '@/components/AuthForm';
export default async function DaftarPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const params = await searchParams;
  const requestedNext = params.next || '/';
  const nextPath = requestedNext.startsWith('/') && !requestedNext.startsWith('//') ? requestedNext : '/';
  return <AuthForm kind="register" nextPath={nextPath}/>;
}
