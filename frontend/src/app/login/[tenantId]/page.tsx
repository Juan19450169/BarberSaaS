import { LoginForm } from '@/features/auth/LoginForm';

interface LoginPageProps {
  params: Promise <{ tenantId: string }> | { tenantId:string };
}

export default async function LoginPage({ params }: LoginPageProps) {
  const resolvedParams = await Promise.resolve(params);
  const tenantId = resolvedParams?.tenantId || '';
  return <LoginForm tenantId={tenantId} />;
}