"use client";

import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";

type ChangePasswordError = { error?: { message?: string } };

export function ChangePasswordForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = new FormData(event.currentTarget);
    setError("");
    setPending(true);

    try {
      const response = await fetch("/api/auth/password", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: form.get("currentPassword"),
          newPassword: form.get("newPassword"),
          confirmPassword: form.get("confirmPassword"),
        }),
      });
      if (!response.ok) {
        const body: ChangePasswordError | null = await response.json().catch(() => null);
        setError(body?.error?.message ?? "Không thể đổi mật khẩu. Vui lòng thử lại.");
        return;
      }

      // Tải trang mới để cập nhật Navbar theo cookie vừa bị xóa.
      window.location.replace("/login?passwordChanged=1");
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} aria-busy={pending} className="mt-5">
      <fieldset disabled={pending} className="space-y-4">
        <Input
          name="currentPassword"
          label="Mật khẩu hiện tại"
          type="password"
          autoComplete="current-password"
          required
        />
        <Input
          name="newPassword"
          label="Mật khẩu mới"
          type="password"
          autoComplete="new-password"
          minLength={8}
          helperText="Ít nhất 8 ký tự và tối đa 72 byte UTF-8."
          required
        />
        <Input
          name="confirmPassword"
          label="Xác nhận mật khẩu mới"
          type="password"
          autoComplete="new-password"
          required
        />
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        <Button type="submit">{pending ? "Đang đổi mật khẩu…" : "Đổi mật khẩu"}</Button>
      </fieldset>
    </form>
  );
}
