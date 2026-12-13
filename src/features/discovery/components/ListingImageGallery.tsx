"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CloseXIcon,
  ExchangeSwapIcon,
  ZoomInIcon,
} from "@/components/ui/Icons";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getNextGalleryIndex } from "../utils";

export interface ListingImageGalleryProps {
  title: string;
  images: string[];
  condition: string;
  conditionLabel?: string;
  status: string;
  allowExchange: boolean;
}

/**
 * ListingImageGallery — Bộ sưu tập hình ảnh tương tác trên trang Chi tiết thiết bị (/listings/[id]).
 * - Hiển thị dải ảnh thu nhỏ từ `imagesJson`, cho phép đổi ảnh chính
 * - Bấm ảnh chính để mở Modal Lightbox phóng to (hỗ trợ phím `Esc` đóng, mũi tên trái/phải chuyển ảnh)
 *
 * Chủ sở hữu: TV4 (UI/UX Lead & Module Discovery).
 */
export function ListingImageGallery({
  title,
  images,
  condition,
  conditionLabel,
  status,
  allowExchange,
}: ListingImageGalleryProps) {
  const safeImages =
    images.length > 0 ? images : ["/images/placeholder-device.svg"];
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);

  const normalizedIndex =
    selectedIndex >= 0 && selectedIndex < safeImages.length ? selectedIndex : 0;
  const activeImage = safeImages[normalizedIndex] ?? safeImages[0];
  const hasMultipleImages = safeImages.length > 1;

  const goToPrevious = useCallback(() => {
    setSelectedIndex((prev) => getNextGalleryIndex(prev, safeImages.length, -1));
  }, [safeImages.length]);

  const goToNext = useCallback(() => {
    setSelectedIndex((prev) => getNextGalleryIndex(prev, safeImages.length, 1));
  }, [safeImages.length]);

  // Lắng nghe phím tắt Esc / Mũi tên trái / Mũi tên phải khi Lightbox đang mở
  useEffect(() => {
    if (!lightboxOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setLightboxOpen(false);
      } else if (event.key === "ArrowLeft" && hasMultipleImages) {
        event.preventDefault();
        goToPrevious();
      } else if (event.key === "ArrowRight" && hasMultipleImages) {
        event.preventDefault();
        goToNext();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxOpen, hasMultipleImages, goToPrevious, goToNext]);

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
      {/* Khung ảnh chính (bấm để mở Lightbox phóng to) */}
      <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-100">
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label={`Phóng to ảnh ${normalizedIndex + 1} của ${title}`}
          className="block h-full w-full cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7c4a2d]"
        >
          <img
            key={activeImage}
            src={activeImage}
            alt={`${title} - hình ${normalizedIndex + 1}`}
            className="animate-elade-fade-in h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        </button>

        {/* Cụm nhãn góc trên bên trái: Tình trạng vật lý & Trạng thái tin */}
        <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap items-center gap-2">
          <StatusBadge
            status={condition}
            entity="condition"
            customLabel={conditionLabel}
            size="md"
            className="bg-white/95 shadow-xs"
          />
          <StatusBadge
            status={status}
            entity="listing"
            size="md"
            className="bg-white/95 shadow-xs"
          />
        </div>

        {/* Nhãn góc trên bên phải: Nhận trao đổi */}
        {allowExchange && (
          <div className="pointer-events-none absolute right-4 top-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-3 py-1 text-xs font-bold text-white shadow-sm">
              <ExchangeSwapIcon className="h-3.5 w-3.5" />
              <span>Nhận trao đổi</span>
            </span>
          </div>
        )}

        {/* Nút chuyển ảnh nhanh ngay trên khung chính nếu có nhiều ảnh */}
        {hasMultipleImages && (
          <>
            <button
              type="button"
              onClick={goToPrevious}
              aria-label="Ảnh trước"
              className="absolute left-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/65 text-base font-bold text-white backdrop-blur-xs transition hover:bg-slate-900/90"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={goToNext}
              aria-label="Ảnh tiếp theo"
              className="absolute right-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/65 text-base font-bold text-white backdrop-blur-xs transition hover:bg-slate-900/90"
            >
              ›
            </button>
          </>
        )}

        {/* Gợi ý phóng to góc dưới bên trái */}
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs transition-all duration-300 hover:scale-105 hover:bg-[#7c4a2d]"
        >
          <ZoomInIcon className="h-3.5 w-3.5" />
          <span>Phóng to</span>
        </button>

        {/* Bộ đếm ảnh góc dưới bên phải */}
        <div className="pointer-events-none absolute bottom-3 right-3 rounded-lg bg-slate-900/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
          Ảnh {normalizedIndex + 1} / {safeImages.length}
        </div>
      </div>

      {/* Dải ảnh thu nhỏ (Thumbnails) */}
      {hasMultipleImages && (
        <div className="mt-3 flex gap-2.5 overflow-x-auto pt-1">
          {safeImages.map((imgUrl, idx) => {
            const isSelected = idx === normalizedIndex;
            return (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                aria-label={`Xem ảnh ${idx + 1} của ${title}`}
                aria-current={isSelected ? "true" : undefined}
                className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-slate-50 transition-all duration-300 hover:-translate-y-0.5 ${
                  isSelected
                    ? "border-[#7c4a2d] ring-2 ring-[#7c4a2d]/25"
                    : "border-slate-200 opacity-75 hover:opacity-100"
                }`}
              >
                <img
                  src={imgUrl}
                  alt={`${title} - ảnh thu nhỏ ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Modal Lightbox phóng to ảnh */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Xem phóng to thư viện ảnh: ${title}`}
          className="animate-elade-fade-in fixed inset-0 z-50 flex flex-col items-center justify-between bg-black/90 p-4 backdrop-blur-md sm:p-6"
          onClick={() => setLightboxOpen(false)}
        >
          {/* Thanh tiêu đề trên cùng của Lightbox */}
          <div
            className="flex w-full max-w-5xl items-center justify-between gap-4 text-white"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{title}</p>
              <p className="text-xs text-slate-300">
                Ảnh {normalizedIndex + 1} / {safeImages.length}
                {hasMultipleImages
                  ? " · Dùng phím ← / → để chuyển ảnh, Esc để đóng"
                  : " · Nhấn Esc để đóng"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Đóng cửa sổ phóng to ảnh"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/80 text-base font-bold text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              <CloseXIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Khu vực ảnh phóng to + mũi tên trái/phải */}
          <div
            className="relative my-4 flex w-full max-w-5xl flex-1 items-center justify-center"
            onClick={(event) => event.stopPropagation()}
          >
            {hasMultipleImages && (
              <button
                type="button"
                onClick={goToPrevious}
                aria-label="Xem ảnh trước"
                className="absolute left-0 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/60 text-xl font-bold text-white transition-all duration-300 hover:scale-105 hover:bg-[#7c4a2d] sm:left-2"
              >
                ‹
              </button>
            )}

            <img
              key={`lb-${activeImage}`}
              src={activeImage}
              alt={`${title} - phóng to ảnh ${normalizedIndex + 1}`}
              className="animate-elade-scale-in max-h-[72vh] max-w-[88vw] rounded-2xl bg-black/40 object-contain shadow-2xl"
            />

            {hasMultipleImages && (
              <button
                type="button"
                onClick={goToNext}
                aria-label="Xem ảnh tiếp theo"
                className="absolute right-0 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/60 text-xl font-bold text-white transition-all duration-300 hover:scale-105 hover:bg-[#7c4a2d] sm:right-2"
              >
                ›
              </button>
            )}
          </div>

          {/* Dải thumbnail phía dưới Lightbox */}
          {hasMultipleImages && (
            <div
              className="flex max-w-full gap-2 overflow-x-auto pb-1"
              onClick={(event) => event.stopPropagation()}
            >
              {safeImages.map((imgUrl, idx) => {
                const isSelected = idx === normalizedIndex;
                return (
                  <button
                    key={`lightbox-${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    aria-label={`Chọn ảnh ${idx + 1} trong Lightbox`}
                    className={`h-14 w-18 shrink-0 overflow-hidden rounded-lg border-2 transition-all duration-300 ${
                      isSelected
                        ? "border-amber-400 ring-2 ring-amber-400/50 scale-105"
                        : "border-white/20 opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${title} - thu nhỏ Lightbox ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
