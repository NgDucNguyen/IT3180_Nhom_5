"use client";

import { useEffect, useState } from "react";
import { getUserGradient } from "./avatar-gradient";

export interface UserAvatarProps {
  userId?: string;
  fullName: string;
  avatarUrl?: string | null;
  className?: string;
}

/**
 * Ảnh đại diện thành viên có fallback tự động:
 * - Nếu có `avatarUrl` hợp lệ: hiển thị ảnh phủ kín khung tròn.
 * - Nếu chưa có ảnh hoặc ảnh bị lỗi tải (404): tự động hiển thị chữ cái đầu tiên
 *   trên nền gradient đồng bộ với ảnh bìa của người dùng.
 */
export function UserAvatar({
  userId,
  fullName,
  avatarUrl,
  className = "h-10 w-10 text-sm",
}: UserAvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [avatarUrl]);

  const initial = fullName.trim().charAt(0).toUpperCase() || "U";
  const gradient = getUserGradient(userId || fullName);
  const showImage = Boolean(avatarUrl && !failed);

  return (
    <span
      style={{ backgroundImage: gradient }}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-extrabold text-white select-none ${className}`.trim()}
    >
      {showImage ? (
        <img
          src={avatarUrl!}
          alt={fullName}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initial
      )}
    </span>
  );
}
