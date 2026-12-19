"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Container, EladeLogo } from "@/components/layout";
import { Button, Card, Input } from "@/components/ui";
import { notifyAuthChanged } from "@/features/cart";
import { isValidPhoneNumber } from "@/features/auth/phone";
import { resolveAuthRedirect } from "@/features/auth/redirect";

export function AuthForm({
  mode,
  passwordChanged = false,
}: {
  mode: "login" | "register";
  passwordChanged?: boolean;
}) {
  const register = mode === "register";
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const phone = String(form.get("phone") ?? "").trim();
      if (register && phone && !isValidPhoneNumber(phone)) {
        setError("Số điện thoại cần có 8–15 chữ số hợp lệ.");
        return;
      }
      if (register && password !== confirmPassword) {
        setError("Mật khẩu xác nhận không khớp.");
        return;
      }
      if (register && [...password].length < 8) {
        setError("Mật khẩu cần ít nhất 8 ký tự.");
        return;
      }
      if (new TextEncoder().encode(password).length > 72) {
        setError("Mật khẩu quá dài, vui lòng rút ngắn lại.");
        return;
      }
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          ...(register ? { fullName: form.get("fullName"), phone } : {}),
        }),
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        const message =
          body &&
          typeof body === "object" &&
          "error" in body &&
          body.error &&
          typeof body.error === "object" &&
          "message" in body.error &&
          typeof body.error.message === "string"
            ? body.error.message
            : "Không thể xác thực. Vui lòng thử lại.";
        setError(message);
        return;
      }
      notifyAuthChanged();
      const payload = body as { data?: { role?: string } };
      router.replace(resolveAuthRedirect(new URLSearchParams(window.location.search).get("next"), payload.data?.role));
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="py-10 sm:py-14">
      <Container>
        <div className="mx-auto w-full max-w-md space-y-5">
          <Card className="animate-elade-fade-up rounded-3xl border-[#e7dfd8] p-6 shadow-xs sm:p-7">
            <div className="mb-5 flex justify-center">
              <Link href="/" className="group inline-flex items-center">
                <EladeLogo size="lg" tone="light" />
              </Link>
            </div>
            <div className="mb-6 grid grid-cols-2 rounded-xl bg-[#f6f4f2] p-1 text-xs font-bold">
              <Link
                href="/login"
                className={`rounded-lg py-2 text-center transition ${
                  !register
                    ? "bg-white text-[#7c4a2d] shadow-2xs"
                    : "text-[#6b5e55] hover:text-[#222222]"
                }`}
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className={`rounded-lg py-2 text-center transition ${
                  register
                    ? "bg-white text-[#7c4a2d] shadow-2xs"
                    : "text-[#6b5e55] hover:text-[#222222]"
                }`}
              >
                Đăng ký
              </Link>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-[#222222]">
              {register ? "Tạo tài khoản" : "Đăng nhập"}
            </h1>

            {passwordChanged && (
              <p
                role="status"
                className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700"
              >
                Đã đổi mật khẩu thành công. Vui lòng đăng nhập lại.
              </p>
            )}

            <form onSubmit={submit} className="mt-6" aria-busy={pending}>
              <fieldset disabled={pending} className="space-y-4">
                {register && (
                  <Input
                    id="fullName"
                    name="fullName"
                    label="Họ và tên"
                    placeholder="Nguyễn Văn An"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={100}
                  />
                )}

                <Input
                  id="email"
                  name="email"
                  type="email"
                  label="Email"
                  placeholder="ban@example.com"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />

                <div className="space-y-1">
                  <div className="relative">
                    <Input
                      id="password"
                      className="pr-12"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      label="Mật khẩu"
                      placeholder={register ? "Ít nhất 8 ký tự" : "Nhập mật khẩu"}
                      autoComplete={register ? "new-password" : "current-password"}
                      required
                      minLength={register ? 8 : 1}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      helperText={register ? "Tối thiểu 8 ký tự." : undefined}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-8 text-xs font-semibold text-[#7c4a2d] hover:underline"
                    >
                      {showPassword ? "Ẩn" : "Hiện"}
                    </button>
                  </div>
                </div>

                {register && (
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    label="Xác nhận mật khẩu"
                    placeholder="Nhập lại mật khẩu"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                  />
                )}

                {register && (
                  <Input
                    id="phone"
                    name="phone"
                    type="tel"
                    label="Số điện thoại (tùy chọn)"
                    placeholder="0901234567"
                    autoComplete="tel"
                    maxLength={20}
                    helperText="Giúp người mua/người bán liên hệ hẹn xem máy thuận tiện hơn."
                  />
                )}

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                  >
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  size="lg"
                  disabled={pending}
                  fullWidth
                  className="mt-2"
                >
                  {pending
                    ? "Đang xử lý…"
                    : register
                      ? "Tạo tài khoản"
                      : "Đăng nhập"}
                </Button>
              </fieldset>
            </form>

            <p className="mt-5 border-t border-[#efeae6] pt-4 text-center text-xs text-[#6b5e55]">
              {register ? "Đã có tài khoản? " : "Chưa có tài khoản? "}
              <Link
                href={register ? "/login" : "/register"}
                className="font-bold text-[#7c4a2d] hover:underline"
              >
                {register ? "Đăng nhập" : "Đăng ký ngay"}
              </Link>
            </p>
          </Card>
        </div>
      </Container>
    </main>
  );
}
