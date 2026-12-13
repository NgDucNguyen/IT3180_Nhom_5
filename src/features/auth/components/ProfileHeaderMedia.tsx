"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { EladeLogo } from "@/components/layout/EladeLogo";
import { getUserGradient } from "@/components/ui/avatar-gradient";
import {
  CameraIcon,
  CheckIcon,
  CloseXIcon,
  ShareLinkIcon,
} from "@/components/ui/Icons";
import { notifyAuthChanged } from "@/features/cart";

export interface ProfileHeaderMediaProps {
  gradientSeed?: string;
  fullName: string;
  initialAvatarUrl: string | null;
  initialCoverUrl: string | null;
  editable?: boolean;
  /** Nội dung thông tin bên cạnh ảnh đại diện (tên, ngày tham gia, khu vực, nút hành động...). */
  children: ReactNode;
  /** Nội dung bổ sung căn phải (nếu có). */
  footer?: ReactNode;
}

/**
 * Nút chia sẻ sao chép liên kết trang cá nhân.
 */
export function ProfileShareButton() {
  const [copied, setCopied] = useState(false);

  function handleShare() {
    if (typeof window === "undefined" || !navigator.clipboard) return;
    void navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd5cc] bg-[#faf7f4] px-3 py-1 text-xs font-semibold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
    >
      {copied ? (
        <>
          <CheckIcon className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>Đã chép link</span>
        </>
      ) : (
        <>
          <ShareLinkIcon className="h-3.5 w-3.5 shrink-0" />
          <span>Chia sẻ</span>
        </>
      )}
    </button>
  );
}

/**
 * Khối Ảnh bìa + Ảnh đại diện trang cá nhân theo bố cục gọn gàng hiện đại:
 * - Ảnh bìa rộng với gradient riêng theo tài khoản, logo ELADE mặc định & nút "Thay đổi ảnh bìa"
 * - Ảnh đại diện tròn nền gradient trùng ảnh bìa + chữ cái đầu tiên (khi chưa đặt ảnh hoặc ảnh lỗi)
 *   kèm nút đổi ảnh / khôi phục ảnh mặc định.
 */
export function ProfileHeaderMedia({
  gradientSeed,
  fullName,
  initialAvatarUrl,
  initialCoverUrl,
  editable = false,
  children,
  footer,
}: ProfileHeaderMediaProps) {
  const router = useRouter();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [coverUrl, setCoverUrl] = useState<string | null>(initialCoverUrl);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [coverBroken, setCoverBroken] = useState(false);
  const [uploadingKind, setUploadingKind] = useState<"avatar" | "cover" | null>(
    null,
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setAvatarUrl(initialAvatarUrl);
    setAvatarBroken(false);
  }, [initialAvatarUrl]);

  useEffect(() => {
    setCoverUrl(initialCoverUrl);
    setCoverBroken(false);
  }, [initialCoverUrl]);

  async function handleFileUpload(kind: "avatar" | "cover", file: File) {
    if (uploadingKind) return;
    setUploadingKind(kind);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("kind", kind);
      formData.append("file", file);

      const response = await fetch("/api/auth/me/media", {
        method: "POST",
        credentials: "same-origin",
        body: formData,
      });
      const body = (await response.json()) as {
        data?: { url?: string };
        error?: { message?: string };
      };

      if (!response.ok || !body.data?.url) {
        setFeedback({
          type: "error",
          text:
            body.error?.message ??
            (kind === "avatar"
              ? "Không thể cập nhật ảnh đại diện."
              : "Không thể cập nhật ảnh bìa."),
        });
        return;
      }

      if (kind === "avatar") {
        setAvatarUrl(body.data.url);
        setAvatarBroken(false);
        setFeedback({ type: "success", text: "Đã cập nhật ảnh đại diện mới." });
      } else {
        setCoverUrl(body.data.url);
        setCoverBroken(false);
        setFeedback({ type: "success", text: "Đã cập nhật ảnh bìa mới." });
      }
      notifyAuthChanged();
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Không thể kết nối máy chủ. Vui lòng thử lại.",
      });
    } finally {
      setUploadingKind(null);
    }
  }

  async function handleResetMedia(kind: "avatar" | "cover") {
    if (uploadingKind) return;
    setUploadingKind(kind);
    setFeedback(null);
    try {
      const response = await fetch("/api/auth/me", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          kind === "avatar" ? { avatarUrl: null } : { coverUrl: null },
        ),
      });
      if (!response.ok) {
        setFeedback({
          type: "error",
          text:
            kind === "avatar"
              ? "Không thể gỡ ảnh đại diện lúc này."
              : "Không thể gỡ ảnh bìa lúc này.",
        });
        return;
      }
      if (kind === "avatar") {
        setAvatarUrl(null);
        setAvatarBroken(false);
        setFeedback({
          type: "success",
          text: "Đã khôi phục ảnh đại diện mặc định.",
        });
      } else {
        setCoverUrl(null);
        setCoverBroken(false);
        setFeedback({
          type: "success",
          text: "Đã khôi phục ảnh bìa mặc định.",
        });
      }
      notifyAuthChanged();
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Không thể kết nối máy chủ." });
    } finally {
      setUploadingKind(null);
    }
  }

  const initialChar = fullName.trim().charAt(0).toUpperCase() || "U";
  const defaultGradient = getUserGradient(gradientSeed || fullName);
  const showCoverImage = Boolean(coverUrl && !coverBroken);
  const showAvatarImage = Boolean(avatarUrl && !avatarBroken);

  return (
    <section className="overflow-hidden rounded-2xl border border-[#e7dfd8] bg-white shadow-2xs">
      {/* Ảnh bìa trang cá nhân */}
      <div
        style={{ backgroundImage: defaultGradient }}
        className="relative h-32 overflow-hidden sm:h-40"
      >
        {showCoverImage ? (
          <img
            src={coverUrl!}
            alt={`Ảnh bìa của ${fullName}`}
            onError={() => setCoverBroken(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <>
            {/* Đường cong trang trí ấm áp và dấu nhận diện ELADE ở giữa ảnh bìa mặc định */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1200 200"
              fill="none"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
            >
              <path
                d="M-60 185 C 180 60, 420 190, 680 95 C 890 20, 1060 150, 1260 45"
                stroke="#F8B654"
                strokeWidth="22"
                strokeLinecap="round"
                opacity="0.45"
              />
              <path
                d="M-40 40 C 210 170, 480 20, 760 140 C 960 220, 1100 80, 1240 160"
                stroke="#FDE68A"
                strokeWidth="12"
                strokeLinecap="round"
                opacity="0.28"
              />
            </svg>
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <EladeLogo size="sm" tone="dark" className="opacity-90 drop-shadow-sm" />
            </div>
          </>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent"
        />

        {editable && (
          <div className="absolute bottom-3 right-3 flex items-center gap-2">
            {coverUrl && (
              <button
                type="button"
                disabled={uploadingKind !== null}
                onClick={() => void handleResetMedia("cover")}
                title="Khôi phục ảnh bìa mặc định"
                aria-label="Khôi phục ảnh bìa mặc định"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#1c1512]/80 text-white backdrop-blur-xs transition hover:bg-[#1c1512] disabled:opacity-50"
              >
                <CloseXIcon className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              disabled={uploadingKind !== null}
              onClick={() => coverInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1c1512]/85 px-3.5 py-2 text-xs font-bold text-white shadow-xs backdrop-blur-xs transition hover:bg-[#1c1512] disabled:opacity-60"
            >
              <CameraIcon className="h-3.5 w-3.5 shrink-0" />
              <span>
                {uploadingKind === "cover" ? "Đang tải..." : "Thay đổi ảnh bìa"}
              </span>
            </button>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.currentTarget.value = "";
                if (file) void handleFileUpload("cover", file);
              }}
            />
          </div>
        )}
      </div>

      {/* Hàng thông tin gọn bên dưới ảnh bìa (Avatar bên trái + Thông tin bên phải) */}
      <div className="px-5 py-5 sm:px-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-5">
            {/* Ảnh đại diện tròn + nút camera nhỏ góc dưới phải */}
            <div className="relative shrink-0">
              <div
                style={{ backgroundImage: defaultGradient }}
                className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-[#e7dfd8] text-2xl font-extrabold text-white shadow-xs select-none sm:h-24 sm:w-24 sm:text-3xl"
              >
                {showAvatarImage ? (
                  <img
                    src={avatarUrl!}
                    alt={fullName}
                    onError={() => setAvatarBroken(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initialChar
                )}
              </div>

              {editable && (
                <>
                  {avatarUrl && (
                    <button
                      type="button"
                      disabled={uploadingKind !== null}
                      onClick={() => void handleResetMedia("avatar")}
                      title="Khôi phục ảnh đại diện mặc định"
                      aria-label="Khôi phục ảnh đại diện mặc định"
                      className="absolute right-0 top-0 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#1c1512]/85 text-white shadow-sm transition hover:bg-rose-600 disabled:opacity-60"
                    >
                      <CloseXIcon className="h-3 w-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={uploadingKind !== null}
                    onClick={() => avatarInputRef.current?.click()}
                    title="Đổi ảnh đại diện"
                    aria-label="Đổi ảnh đại diện"
                    className="absolute bottom-0 right-0 inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#1c1512] text-white shadow-sm transition hover:bg-[#7c4a2d] disabled:opacity-60"
                  >
                    <CameraIcon className="h-3.5 w-3.5" />
                  </button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.currentTarget.value = "";
                      if (file) void handleFileUpload("avatar", file);
                    }}
                  />
                </>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">{children}</div>
          </div>

          {footer && <div className="shrink-0">{footer}</div>}
        </div>

        {feedback && (
          <p
            role={feedback.type === "error" ? "alert" : "status"}
            className={`mt-4 rounded-xl px-3.5 py-2 text-xs font-semibold ${
              feedback.type === "error"
                ? "bg-rose-50 text-rose-700"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {feedback.text}
          </p>
        )}
      </div>
    </section>
  );
}
