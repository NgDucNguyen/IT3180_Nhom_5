import { AuthForm } from "@/features/auth/components/AuthForm";

export const metadata = { title: "Đăng nhập | Elade", description: "Đăng nhập tài khoản Elade." };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ passwordChanged?: string | string[] }>;
}) {
  const { passwordChanged } = await searchParams;
  return <AuthForm mode="login" passwordChanged={passwordChanged === "1"} />;
}
