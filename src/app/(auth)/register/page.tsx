import { AuthForm } from "@/features/auth/components/AuthForm";

export const metadata = { title: "Đăng ký | Elade", description: "Tạo tài khoản thành viên Elade." };

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}
