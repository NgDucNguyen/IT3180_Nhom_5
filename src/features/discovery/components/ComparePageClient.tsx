"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangleIcon,
  BanknoteIcon,
  CheckIcon,
  CloseXIcon,
  ExchangeSwapIcon,
  LightbulbIcon,
  SettingsGearIcon,
  SparklesIcon,
  StorefrontIcon,
} from "@/components/ui/Icons";
import { PriceText } from "@/components/ui/PriceText";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  MAX_COMPARE_ITEMS,
  buildCompareHref,
  type ComparisonSpecRow,
} from "../compare";
import {
  clearCompareItems,
  readCompareItems,
  removeCompareItem,
  writeCompareItems,
} from "../compare-storage";

export interface CompareClientListing {
  id: string;
  title: string;
  price: number;
  condition: string;
  allowExchange: boolean;
  exchangePreference: string | null;
  image: string;
  categoryName: string;
  categorySlug: string;
  brandName: string;
  sellerId: string;
  sellerName: string;
  shopName: string | null;
  shopSlug: string | null;
  shopVerified: boolean;
}

export interface ComparePageClientProps {
  listings: CompareClientListing[];
  specRows: ComparisonSpecRow[];
  requestedIds: string[];
  hasQueryIds: boolean;
  skippedCount: number;
}

/**
 * ComparePageClient — Giao diện tương tác cho bảng so sánh cấu hình thiết bị (`/compare`).
 * Hỗ trợ:
 * - Tự khôi phục danh sách từ localStorage nếu truy cập `/compare` không kèm `?ids=`
 * - Dọn các ID hết hạn / không còn `ACTIVE` khỏi localStorage khi mở `/compare?ids=...`
 * - Bật/tắt chế độ "Chỉ hiện thông số khác biệt"
 * - Bỏ từng thiết bị hoặc xoá toàn bộ danh sách so sánh (đồng bộ cả URL và localStorage)
 *
 * Chủ sở hữu: TV4 (UI/UX Lead & Module Discovery).
 */
export function ComparePageClient({
  listings,
  specRows,
  requestedIds,
  hasQueryIds,
  skippedCount,
}: ComparePageClientProps) {
  const router = useRouter();
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const requestedIdsKey = requestedIds.join(",");

  // Đồng bộ localStorage với danh sách tin ACTIVE trên URL hoặc khôi phục khi mở `/compare` trống
  useEffect(() => {
    if (hasQueryIds) {
      if (listings.length > 0) {
        // Giữ lại duy nhất các tin ACTIVE hợp lệ từ URL
        writeCompareItems(
          listings.map((item) => ({
            id: item.id,
            title: item.title,
            price: item.price,
            image: item.image,
            categoryName: item.categoryName,
          })),
        );
      } else if (requestedIdsKey.length > 0) {
        // Toàn bộ ID trên URL không còn ACTIVE -> dọn sạch các ID hết hạn khỏi localStorage
        const staleSet = new Set(requestedIdsKey.split(","));
        const remaining = readCompareItems().filter(
          (item) => !staleSet.has(item.id),
        );
        writeCompareItems(remaining);
      }
      return;
    }

    const stored = readCompareItems();
    if (stored.length > 0) {
      router.replace(buildCompareHref(stored.map((item) => item.id)));
    }
  }, [hasQueryIds, listings, requestedIdsKey, router]);

  function handleRemoveListing(id: string) {
    removeCompareItem(id);
    const remainingIds = listings
      .filter((item) => item.id !== id)
      .map((item) => item.id);
    router.push(buildCompareHref(remainingIds));
  }

  function handleClearAll() {
    clearCompareItems();
    router.push("/compare");
  }

  const lowestPrice =
    listings.length >= 2
      ? Math.min(...listings.map((item) => item.price))
      : null;

  const diffCount = specRows.filter((row) => row.hasDifference).length;
  const visibleSpecRows = onlyDifferences
    ? specRows.filter((row) => row.hasDifference)
    : specRows;

  // Khi không có tin ACTIVE hợp lệ nào, chỉ giữ effect khôi phục localStorage và cảnh báo bỏ qua (nếu có)
  if (listings.length === 0) {
    if (skippedCount > 0) {
      return (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900"
        >
          <AlertTriangleIcon className="h-4 w-4 shrink-0" />
          <span>
            Đã bỏ qua {skippedCount} tin đăng không tồn tại hoặc không còn ở
            trạng thái ACTIVE.
          </span>
        </div>
      );
    }
    return null;
  }

  return (
    <div className="space-y-5">
      {/* Thanh trạng thái & bộ lọc hiển thị khác biệt */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="rounded-lg bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700">
            Đang so sánh {listings.length}/{MAX_COMPARE_ITEMS} thiết bị
          </span>
          {listings.length >= 2 && (
            <span>
              Có <strong className="text-amber-700">{diffCount}</strong> /{" "}
              <strong>{specRows.length}</strong> thông số khác nhau
            </span>
          )}
          {skippedCount > 0 && (
            <span className="rounded-lg bg-amber-50 px-2.5 py-1 font-medium text-amber-800">
              Đã bỏ qua {skippedCount} tin không còn ở trạng thái ACTIVE
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {listings.length >= 2 && specRows.length > 0 && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={onlyDifferences}
                onChange={(e) => setOnlyDifferences(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Chỉ hiện thông số khác biệt</span>
            </label>
          )}

          {listings.length < MAX_COMPARE_ITEMS && (
            <Link
              href="/listings"
              className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
            >
              + Chọn thêm thiết bị
            </Link>
          )}

          <button
            type="button"
            onClick={handleClearAll}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            Xoá tất cả
          </button>
        </div>
      </div>

      {listings.length === 1 && (
        <div className="flex items-start gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs font-medium text-indigo-900">
          <LightbulbIcon className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
          <span>
            Bạn mới chọn <strong>1 thiết bị</strong>. Hãy chọn thêm 1–2 thiết bị
            nữa từ trang{" "}
            <Link href="/listings" className="font-bold underline">
              Khám phá
            </Link>{" "}
            hoặc danh sách gợi ý bên dưới để so sánh sự khác biệt về cấu hình.
          </span>
        </div>
      )}

      {/* Bảng so sánh cạnh nhau */}
      <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 align-top">
              <th
                scope="col"
                className="w-44 p-4 text-xs font-bold uppercase tracking-wider text-slate-500 sm:w-52"
              >
                Tiêu chí so sánh
              </th>
              {listings.map((item) => (
                <th
                  key={item.id}
                  scope="col"
                  className="min-w-[220px] border-l border-slate-200 p-4 align-top"
                >
                  <div className="flex flex-col gap-3">
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-100">
                      <Link href={`/listings/${item.id}`}>
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-full w-full object-cover transition hover:scale-105"
                        />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemoveListing(item.id)}
                        aria-label={`Bỏ ${item.title} khỏi bảng so sánh`}
                        className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/75 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-rose-600"
                      >
                        <CloseXIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                        <span>{item.categoryName}</span>
                        <span>•</span>
                        <span>{item.brandName}</span>
                      </div>
                      <Link
                        href={`/listings/${item.id}`}
                        className="mt-1 line-clamp-2 block text-sm font-extrabold text-slate-900 transition hover:text-indigo-600"
                      >
                        {item.title}
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/listings/${item.id}`}
                        className="inline-flex flex-1 items-center justify-center rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-indigo-500"
                      >
                        Xem chi tiết →
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemoveListing(item.id)}
                        className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                      >
                        Bỏ chọn
                      </button>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            {/* Hàng: Giá bán */}
            <tr className="bg-white">
              <th
                scope="row"
                className="p-4 text-xs font-bold text-slate-700 sm:text-sm"
              >
                <span className="inline-flex items-center gap-1.5">
                  <BanknoteIcon className="h-4 w-4 text-[#7c4a2d]" />
                  <span>Giá niêm yết</span>
                </span>
              </th>
              {listings.map((item) => {
                const isBestPrice =
                  lowestPrice !== null && item.price === lowestPrice;
                return (
                  <td
                    key={`${item.id}-price`}
                    className="border-l border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <PriceText amount={item.price} size="md" />
                      {isBestPrice && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          Giá tốt nhất
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

            {/* Hàng: Tình trạng thiết bị */}
            <tr className="bg-slate-50/50">
              <th
                scope="row"
                className="p-4 text-xs font-bold text-slate-700 sm:text-sm"
              >
                <span className="inline-flex items-center gap-1.5">
                  <SparklesIcon className="h-4 w-4 text-amber-600" />
                  <span>Tình trạng</span>
                </span>
              </th>
              {listings.map((item) => (
                <td
                  key={`${item.id}-condition`}
                  className="border-l border-slate-200 p-4"
                >
                  <StatusBadge status={item.condition} entity="condition" />
                </td>
              ))}
            </tr>

            {/* Hàng: Hỗ trợ trao đổi */}
            <tr className="bg-white">
              <th
                scope="row"
                className="p-4 text-xs font-bold text-slate-700 sm:text-sm"
              >
                <span className="inline-flex items-center gap-1.5">
                  <ExchangeSwapIcon className="h-4 w-4 text-violet-600" />
                  <span>Hỗ trợ trao đổi</span>
                </span>
              </th>
              {listings.map((item) => (
                <td
                  key={`${item.id}-exchange`}
                  className="border-l border-slate-200 p-4"
                >
                  {item.allowExchange ? (
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-bold text-violet-700">
                        <CheckIcon className="h-3.5 w-3.5" />
                        <span>Nhận trao đổi</span>
                      </span>
                      {item.exchangePreference && (
                        <p className="text-xs text-slate-600">
                          {item.exchangePreference}
                        </p>
                      )}
                    </div>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                      Chỉ bán thẳng
                    </span>
                  )}
                </td>
              ))}
            </tr>

            {/* Hàng: Cửa hàng / Người bán */}
            <tr className="bg-slate-50/50">
              <th
                scope="row"
                className="p-4 text-xs font-bold text-slate-700 sm:text-sm"
              >
                <span className="inline-flex items-center gap-1.5">
                  <StorefrontIcon className="h-4 w-4 text-[#7c4a2d]" />
                  <span>Shop / Người bán</span>
                </span>
              </th>
              {listings.map((item) => (
                <td
                  key={`${item.id}-seller`}
                  className="border-l border-slate-200 p-4"
                >
                  <Link
                    href={`/users/${item.sellerId}`}
                    className="inline-flex items-center gap-1 font-bold text-[#7c4a2d] hover:underline"
                  >
                    <span>{item.sellerName}</span>
                    {item.shopVerified && (
                      <span
                        title="Thành viên đã xác minh"
                        className="inline-flex items-center text-emerald-600"
                      >
                        <CheckIcon className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </Link>
                </td>
              ))}
            </tr>

            {/* Dải tiêu đề phần thông số kỹ thuật specsJson */}
            <tr className="bg-slate-900 text-white">
              <th
                colSpan={listings.length + 1}
                className="px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider"
              >
                <span className="inline-flex items-center gap-2">
                  <SettingsGearIcon className="h-4 w-4 text-amber-300" />
                  <span>Bảng so sánh thông số kỹ thuật (specsJson)</span>
                </span>
              </th>
            </tr>

            {visibleSpecRows.length === 0 ? (
              <tr>
                <td
                  colSpan={listings.length + 1}
                  className="p-6 text-center text-xs text-slate-500"
                >
                  {onlyDifferences
                    ? "Các thiết bị đang chọn không có thông số kỹ thuật nào khác nhau."
                    : "Các thiết bị này chưa có dữ liệu thông số kỹ thuật chi tiết."}
                </td>
              </tr>
            ) : (
              visibleSpecRows.map((row) => (
                <tr
                  key={row.key}
                  className={
                    row.hasDifference
                      ? "bg-amber-50/70"
                      : "bg-white hover:bg-slate-50/60"
                  }
                >
                  <th
                    scope="row"
                    className="p-4 text-xs font-semibold text-slate-700 sm:text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>{row.label}</span>
                      {row.hasDifference && (
                        <span className="rounded bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                          Khác biệt
                        </span>
                      )}
                    </div>
                  </th>
                  {row.values.map((val, idx) => (
                    <td
                      key={`${row.key}-${listings[idx]?.id ?? idx}`}
                      className={`border-l border-slate-200 p-4 font-medium ${
                        val === null
                          ? "text-slate-400"
                          : row.hasDifference
                            ? "font-semibold text-slate-900"
                            : "text-slate-700"
                      }`}
                    >
                      {val ?? "-"}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
