"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ConfirmDialog, StatusBadge } from "@/components/ui";
import { notifyAuthChanged } from "@/features/cart";
import { ChangePasswordForm } from "./ChangePasswordForm";

export function SecurityPanel({ status, profileComplete }: { status: string; profileComplete: boolean }) {
  const router = useRouter();
  const busy = useRef(false);
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function logoutAll() {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout-all", { method: "POST", credentials: "same-origin" });
      if (!response.ok && response.status !== 401) {
        const body: { error?: { message?: string } } = await response.json();
        throw new Error(body.error?.message ?? "Chưa thể đăng xuất mọi thiết bị.");
      }
      notifyAuthChanged();
      router.replace("/login");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể kết nối máy chủ.");
    } finally { busy.current = false; setPending(false); setConfirm(false); }
  }
  return <section className="mt-4 space-y-5">
    <div className="flex items-center gap-2 text-sm text-muted-foreground">Trạng thái tài khoản <StatusBadge entity="user" status={status} /></div>
    <p className="text-sm text-muted-foreground">{profileComplete ? "Hồ sơ liên hệ đã có thông tin cơ bản."
      : "Bạn có thể bổ sung số điện thoại và khu vực để thuận tiện liên hệ giao dịch."}</p>
    <ChangePasswordForm />
    <div className="border-t border-border pt-4">
      <p className="mb-3 text-sm text-muted-foreground">Đổi mật khẩu hoặc đăng xuất mọi thiết bị sẽ vô hiệu hóa các phiên đăng nhập cũ, bao gồm phiên hiện tại.</p>
      <Button variant="outline" disabled={pending} onClick={() => setConfirm(true)}>Đăng xuất mọi thiết bị</Button>
      {error && <p role="alert" className="mt-3 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
    </div>
    <ConfirmDialog open={confirm} onClose={() => { if (!pending) setConfirm(false); }}
      onConfirm={() => void logoutAll()} title="Đăng xuất mọi thiết bị?"
      description="Bạn sẽ cần đăng nhập lại trên tất cả thiết bị, kể cả thiết bị hiện tại."
      confirmLabel="Đăng xuất tất cả" isLoading={pending} />
  </section>;
}
