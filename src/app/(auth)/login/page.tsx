import { AuthForm } from "@/features/auth/components/AuthForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ passwordChanged?: string | string[] }>;
}) {
  const { passwordChanged } = await searchParams;
  return <AuthForm mode="login" passwordChanged={passwordChanged === "1"} />;
}
