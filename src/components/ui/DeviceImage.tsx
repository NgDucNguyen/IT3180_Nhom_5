"use client";

import { useEffect, useState, type ImgHTMLAttributes } from "react";

const DEFAULT_FALLBACK_SRC = "/images/placeholder-device.svg";

export interface DeviceImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
}

/**
 * DeviceImage — Hiển thị ảnh thiết bị có fallback tự động sang `/images/placeholder-device.svg`
 * khi ảnh lỗi tải (404 / hỏng URL), tránh hiện biểu tượng ảnh vỡ trên UI.
 */
export function DeviceImage({
  src,
  alt = "",
  fallbackSrc = DEFAULT_FALLBACK_SRC,
  onError,
  ...rest
}: DeviceImageProps) {
  const resolvedInitial =
    typeof src === "string" && src.trim().length > 0 ? src : fallbackSrc;
  const [currentSrc, setCurrentSrc] = useState<string>(resolvedInitial);

  useEffect(() => {
    setCurrentSrc(
      typeof src === "string" && src.trim().length > 0 ? src : fallbackSrc,
    );
  }, [src, fallbackSrc]);

  return (
    <img
      {...rest}
      src={currentSrc}
      alt={alt}
      onError={(event) => {
        if (currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        }
        onError?.(event);
      }}
    />
  );
}
