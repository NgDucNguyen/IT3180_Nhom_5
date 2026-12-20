"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Select } from "@/components/ui";
import { notifyAuthChanged } from "@/features/cart";
import { isValidPhoneNumber } from "@/features/auth/phone";
import { VIETNAM_CITIES } from "@/lib/constants";

interface ProfileFormProps {
  fullName: string;
  phone: string | null;
  city: string;
  avatarUrl: string | null;
}

export function ProfileForm(profile: ProfileFormProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("profileFullName") ?? "").trim();
    const phone = String(form.get("profilePhone") ?? "").trim();
    const city = String(form.get("profileCity") ?? "").trim();
    const avatarUrl = String(form.get("profileAvatarUrl") ?? "").trim();
    setError("");
    setSuccess("");
    if (fullName.length < 2 || fullName.length > 100) {
      setError("Họ tên cần từ 2 đến 100 ký tự.");
      return;
    }
    if (phone && !isValidPhoneNumber(phone)) {
      setError("Số điện thoại cần có 8–15 chữ số hợp lệ.");
      return;
    }
    const changes = {
      ...(fullName !== profile.fullName ? { fullName } : {}),
      ...((phone || null) !== profile.phone ? { phone: phone || null } : {}),
      ...(city !== profile.city ? { city } : {}),
      ...((avatarUrl || null) !== profile.avatarUrl ? { avatarUrl: avatarUrl || null } : {}),
    };
    if (!Object.keys(changes).length) {
      setSuccess("Không có thay đổi cần lưu.");
      return;
    }
    setPending(true);
    try {
      const response = await fetch("/api/auth/me", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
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
            : "Không thể cập nhật hồ sơ. Vui lòng thử lại.";
        setError(message);
        return;
      }
      setSuccess("Đã lưu thay đổi hồ sơ thành công.");
      notifyAuthChanged();
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} aria-busy={pending} className="mt-5 space-y-4">
      <fieldset disabled={pending} className="space-y-4">
        <Input
          id="profileFullName"
          name="profileFullName"
          label="Họ và tên"
          defaultValue={profile.fullName}
          required
          minLength={2}
          maxLength={100}
          autoComplete="name"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="profilePhone"
            name="profilePhone"
            label="Số điện thoại"
            type="tel"
            defaultValue={profile.phone ?? ""}
            maxLength={20}
            autoComplete="tel"
            helperText="8–15 chữ số; để trống để xóa."
          />
          <Select
            id="profileCity"
            name="profileCity"
            label="Khu vực giao dịch"
            defaultValue={profile.city || "Hà Nội"}
            options={[...new Set<string>([profile.city || "Hà Nội", ...VIETNAM_CITIES])].map((city) => ({ value: city, label: city }))}
          />
        </div>
        <Input
          id="profileAvatarUrl"
          name="profileAvatarUrl"
          label="URL ảnh đại diện"
          defaultValue={profile.avatarUrl ?? ""}
          maxLength={2048}
          helperText="Đường dẫn ảnh / hoặc URL http/https. Để trống để dùng ảnh mặc định."
        />
        {error && (
          <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </p>
        )}
        {success && (
          <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
            {success}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "Đang lưu…" : "Lưu thay đổi"}
        </Button>
      </fieldset>
    </form>
  );
}
