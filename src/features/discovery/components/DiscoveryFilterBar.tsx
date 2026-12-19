"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Modal } from "@/components/ui";
import {
  CategoryIcon,
  CloseXIcon,
  ExchangeSwapIcon,
  FilterSlidersIcon,
  GridViewIcon,
  ListViewIcon,
  LocationPinIcon,
  SearchIcon,
} from "@/components/ui/Icons";
import {
  CONDITION_LABEL_VI,
  CONDITION_VALUES,
  VIETNAM_CITIES,
  type Condition,
} from "@/lib/constants";
import type {
  CatalogBrandItem,
  CatalogCategoryItem,
  DiscoveryFilterParams,
  SortOption,
  ViewMode,
} from "../types";

export interface DiscoveryFilterBarProps {
  categories: CatalogCategoryItem[];
  brands: CatalogBrandItem[];
  appliedFilters: DiscoveryFilterParams;
  totalResults: number;
}

const PRICE_PRESETS = [
  { label: "Dưới 5 triệu", min: undefined, max: 5_000_000 },
  { label: "5 – 15 triệu", min: 5_000_000, max: 15_000_000 },
  { label: "15 – 30 triệu", min: 15_000_000, max: 30_000_000 },
  { label: "Trên 30 triệu", min: 30_000_000, max: undefined },
] as const;

function buildUrl(next: Partial<DiscoveryFilterParams>): string {
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.category) params.set("category", next.category);
  if (next.brand) params.set("brand", next.brand);
  if (next.city) params.set("city", next.city);
  if (next.condition) params.set("condition", next.condition);
  if (next.minPrice !== undefined) params.set("minPrice", String(next.minPrice));
  if (next.maxPrice !== undefined) params.set("maxPrice", String(next.maxPrice));
  if (next.allowExchange) params.set("allowExchange", "true");
  if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
  if (next.view && next.view !== "grid") params.set("view", next.view);
  const qs = params.toString();
  return qs ? `/listings?${qs}` : "/listings";
}

/**
 * Thanh bộ lọc ngang + Modal Lọc Nâng Cao tông Nâu Ấm.
 * Thay thế hoàn toàn sidebar trái truyền thống để dành 100% chiều ngang cho lưới sản phẩm.
 */
export function DiscoveryFilterBar({
  categories,
  brands,
  appliedFilters,
  totalResults,
}: DiscoveryFilterBarProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [searchInput, setSearchInput] = useState(appliedFilters.q ?? "");

  useEffect(() => {
    setSearchInput(appliedFilters.q ?? "");
  }, [appliedFilters.q]);

  const normalizedAppliedCategory =
    categories.find(
      (c) => c.slug === appliedFilters.category || c.id === appliedFilters.category,
    )?.slug ??
    appliedFilters.category ??
    "";
  const normalizedAppliedBrand =
    brands.find(
      (b) => b.slug === appliedFilters.brand || b.id === appliedFilters.brand,
    )?.slug ??
    appliedFilters.brand ??
    "";

  // State tạm cho Modal lọc nâng cao
  const [draftCategory, setDraftCategory] = useState(normalizedAppliedCategory);
  const [draftBrand, setDraftBrand] = useState(normalizedAppliedBrand);
  const [draftCity, setDraftCity] = useState(appliedFilters.city ?? "");
  const [draftCondition, setDraftCondition] = useState<string>(
    appliedFilters.condition ?? "",
  );
  const [draftMinPrice, setDraftMinPrice] = useState(
    appliedFilters.minPrice !== undefined ? String(appliedFilters.minPrice) : "",
  );
  const [draftMaxPrice, setDraftMaxPrice] = useState(
    appliedFilters.maxPrice !== undefined ? String(appliedFilters.maxPrice) : "",
  );
  const [draftAllowExchange, setDraftAllowExchange] = useState(
    Boolean(appliedFilters.allowExchange),
  );

  function openFilterModal() {
    setDraftCategory(normalizedAppliedCategory);
    setDraftBrand(normalizedAppliedBrand);
    setDraftCity(appliedFilters.city ?? "");
    setDraftCondition(appliedFilters.condition ?? "");
    setDraftMinPrice(
      appliedFilters.minPrice !== undefined ? String(appliedFilters.minPrice) : "",
    );
    setDraftMaxPrice(
      appliedFilters.maxPrice !== undefined ? String(appliedFilters.maxPrice) : "",
    );
    setDraftAllowExchange(Boolean(appliedFilters.allowExchange));
    setModalOpen(true);
  }

  function pushPatch(patch: Partial<DiscoveryFilterParams>) {
    const merged: Partial<DiscoveryFilterParams> = {
      ...appliedFilters,
      ...patch,
    };
    router.push(buildUrl(merged));
  }

  function handleApplyModal() {
    const minNum = draftMinPrice.trim() ? Number(draftMinPrice.trim()) : undefined;
    const maxNum = draftMaxPrice.trim() ? Number(draftMaxPrice.trim()) : undefined;
    setModalOpen(false);
    pushPatch({
      category: draftCategory || undefined,
      brand: draftBrand || undefined,
      city: draftCity || undefined,
      condition: (draftCondition || undefined) as Condition | undefined,
      minPrice: minNum !== undefined && Number.isFinite(minNum) && minNum >= 0 ? minNum : undefined,
      maxPrice: maxNum !== undefined && Number.isFinite(maxNum) && maxNum >= 0 ? maxNum : undefined,
      allowExchange: draftAllowExchange ? true : undefined,
    });
  }

  function handleResetModal() {
    setDraftCategory("");
    setDraftBrand("");
    setDraftCity("");
    setDraftCondition("");
    setDraftMinPrice("");
    setDraftMaxPrice("");
    setDraftAllowExchange(false);
  }

  const activeFilterCount = [
    appliedFilters.category,
    appliedFilters.brand,
    appliedFilters.city,
    appliedFilters.condition,
    appliedFilters.minPrice !== undefined ? "min" : undefined,
    appliedFilters.maxPrice !== undefined ? "max" : undefined,
    appliedFilters.allowExchange ? "exchange" : undefined,
  ].filter(Boolean).length;

  const currentView: ViewMode = appliedFilters.view === "list" ? "list" : "grid";

  const activeCategoryName = categories.find(
    (c) => c.slug === appliedFilters.category || c.id === appliedFilters.category,
  )?.name;
  const activeBrandName = brands.find(
    (b) => b.slug === appliedFilters.brand || b.id === appliedFilters.brand,
  )?.name;

  function handleInlineSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    pushPatch({ q: searchInput.trim() || undefined });
  }

  const hasNonBrandFilters = Boolean(
    appliedFilters.q ||
      appliedFilters.category ||
      appliedFilters.city ||
      appliedFilters.condition ||
      appliedFilters.minPrice !== undefined ||
      appliedFilters.maxPrice !== undefined ||
      appliedFilters.allowExchange,
  );

  // Khi đã lọc theo tiêu chí khác (ví dụ danh mục Điện thoại), chỉ hiển thị các hãng có tin khớp
  // (vẫn giữ hãng đang chọn để người dùng không bị mất trạng thái dropdown).
  const visibleBrands = hasNonBrandFilters
    ? brands.filter(
        (b) =>
          b.activeCount > 0 ||
          b.slug === normalizedAppliedBrand ||
          b.id === appliedFilters.brand,
      )
    : brands;

  // Trong Modal: nếu người dùng đổi hoặc bỏ chọn draftCategory so với category đang áp dụng,
  // hiển thị toàn bộ danh sách hãng để không bị kẹt bởi bộ đếm của danh mục cũ.
  const modalVisibleBrands =
    draftCategory === normalizedAppliedCategory
      ? brands.filter(
          (b) =>
            !hasNonBrandFilters ||
            b.activeCount > 0 ||
            b.slug === draftBrand ||
            b.id === draftBrand,
        )
      : brands;

  return (
    <div className="min-w-0 space-y-4">
      {/* 1. Khung tìm kiếm & bộ lọc ngang hợp nhất */}
      <div
        id="listings-search-filter-sentinel"
        className="overflow-hidden rounded-2xl border border-[#e7dfd8] bg-white p-3 shadow-2xs sm:p-3.5"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {/* Hàng 1 trên mobile: Thanh tìm kiếm + Nút Lọc Nâng Cao */}
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:min-w-[220px]">
            <form
              onSubmit={handleInlineSearchSubmit}
              role="search"
              className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full border border-[#dfd5cc] bg-[#faf7f4] py-1 pl-3 pr-1 transition focus-within:border-[#7c4a2d] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#7c4a2d]/15 sm:pl-3.5"
            >
              <SearchIcon className="h-4 w-4 shrink-0 text-[#8c7a6b]" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm sản phẩm..."
                aria-label="Tìm kiếm thiết bị điện tử"
                className="min-w-0 w-full bg-transparent text-xs text-[#222222] placeholder:text-[#8c7a6b] focus:outline-none sm:text-sm"
              />
              <button
                type="submit"
                aria-label="Tìm kiếm"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#7c4a2d] text-white transition hover:bg-[#633922]"
              >
                <SearchIcon className="h-3.5 w-3.5" />
              </button>
            </form>

            {/* Nút Lọc Nâng Cao */}
            <button
              type="button"
              onClick={openFilterModal}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold transition sm:px-3.5 ${
                activeFilterCount > 0
                  ? "border-[#7c4a2d] bg-[#f5ece4] text-[#7c4a2d]"
                  : "border-[#dfd5cc] bg-white text-[#3e2723] hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
              }`}
            >
              <FilterSlidersIcon className="h-3.5 w-3.5" />
              <span>Lọc</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#7c4a2d] px-1 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Hàng 2 trên mobile: Lưới 2 cột gọn gàng, tự chuyển flex ngang trên sm+ */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            {/* Dropdown nhanh Khu vực */}
            <div className="relative flex min-w-0 items-center">
              <LocationPinIcon className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 shrink-0 text-[#7c4a2d] sm:left-3" />
              <select
                aria-label="Lọc theo khu vực"
                value={appliedFilters.city ?? ""}
                onChange={(e) => pushPatch({ city: e.target.value || undefined })}
                className="w-full min-w-0 truncate rounded-full border border-[#dfd5cc] bg-[#faf7f4] py-2 pl-7 pr-2.5 text-xs font-semibold text-[#3e2723] focus:border-[#7c4a2d] focus:outline-none sm:w-auto sm:pl-8 sm:pr-3"
              >
                <option value="">Toàn quốc</option>
                {VIETNAM_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            {/* Dropdown nhanh Thương hiệu (số lượng cập nhật theo bộ lọc hiện tại) */}
            <select
              aria-label="Lọc theo thương hiệu"
              value={normalizedAppliedBrand}
              onChange={(e) => pushPatch({ brand: e.target.value || undefined })}
              className="w-full min-w-0 truncate rounded-full border border-[#dfd5cc] bg-[#faf7f4] px-2.5 py-2 text-xs font-semibold text-[#3e2723] focus:border-[#7c4a2d] focus:outline-none sm:w-auto sm:px-3"
            >
              <option value="">Tất cả hãng</option>
              {visibleBrands.map((brand) => (
                <option key={brand.id} value={brand.slug}>
                  {brand.name} ({brand.activeCount})
                </option>
              ))}
            </select>

            {/* Dropdown nhanh Tình trạng */}
            <select
              aria-label="Lọc theo tình trạng"
              value={appliedFilters.condition ?? ""}
              onChange={(e) =>
                pushPatch({
                  condition: (e.target.value || undefined) as Condition | undefined,
                })
              }
              className="w-full min-w-0 truncate rounded-full border border-[#dfd5cc] bg-[#faf7f4] px-2.5 py-2 text-xs font-semibold text-[#3e2723] focus:border-[#7c4a2d] focus:outline-none sm:w-auto sm:px-3"
            >
              <option value="">Tình trạng</option>
              {CONDITION_VALUES.map((cond) => (
                <option key={cond} value={cond}>
                  {CONDITION_LABEL_VI[cond]}
                </option>
              ))}
            </select>

            {/* Pill bật/tắt nhanh Nhận trao đổi */}
            <button
              type="button"
              onClick={() =>
                pushPatch({
                  allowExchange: appliedFilters.allowExchange ? undefined : true,
                })
              }
              className={`inline-flex w-full min-w-0 items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold transition sm:w-auto sm:px-3.5 ${
                appliedFilters.allowExchange
                  ? "border-violet-600 bg-violet-600 text-white"
                  : "border-[#dfd5cc] bg-white text-[#57493f] hover:border-violet-400 hover:text-violet-700"
              }`}
            >
              <ExchangeSwapIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Nhận trao đổi</span>
            </button>
          </div>
        </div>

        {/* Hàng biểu tượng danh mục tối giản */}
        <div className="mt-3 flex items-center gap-2 overflow-x-auto border-t border-[#f2ece7] pt-3 pb-0.5">
          <button
            type="button"
            onClick={() => pushPatch({ category: undefined })}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
              !appliedFilters.category
                ? "bg-[#7c4a2d] text-white"
                : "bg-[#f6f4f2] text-[#3e2723] hover:bg-[#efeae6]"
            }`}
          >
            <span>Tất cả</span>
          </button>
          {categories.map((cat) => {
            const active =
              appliedFilters.category === cat.slug ||
              appliedFilters.category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  pushPatch({ category: active ? undefined : cat.slug })
                }
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#7c4a2d] text-white"
                    : "bg-[#f6f4f2] text-[#3e2723] hover:bg-[#f5ece4] hover:text-[#7c4a2d]"
                }`}
              >
                <CategoryIcon
                  slugOrIcon={cat.slug || cat.icon}
                  className="h-3.5 w-3.5 shrink-0"
                />
                <span>{cat.name}</span>
                <span
                  className={`text-[10px] ${
                    active ? "text-amber-100" : "text-[#8c7a6b]"
                  }`}
                >
                  ({cat.activeCount})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Feed Toolbar: Số kết quả + Sắp xếp + Chuyển dạng Lưới/Danh sách */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#e7dfd8] bg-white px-3 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-4 text-xs sm:text-sm">
          <span className="truncate font-semibold text-[#57493f]">
            Tìm thấy{" "}
            <strong className="font-extrabold text-[#222222]">
              {totalResults}
            </strong>{" "}
            tin đăng
            {appliedFilters.q ? (
              <span>
                {" "}
                cho{" "}
                <strong className="text-[#7c4a2d]">
                  &ldquo;{appliedFilters.q}&rdquo;
                </strong>
              </span>
            ) : null}
          </span>
        </div>

        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
          <select
            aria-label="Sắp xếp tin đăng"
            value={appliedFilters.sort}
            onChange={(e) => pushPatch({ sort: e.target.value as SortOption })}
            className="min-w-0 flex-1 rounded-xl border border-[#dfd5cc] bg-[#faf7f4] px-2.5 py-1.5 text-xs font-semibold text-[#3e2723] focus:border-[#7c4a2d] focus:outline-none sm:flex-initial sm:px-3"
          >
            <option value="newest">Tin mới nhất</option>
            <option value="price_asc">Giá thấp đến cao</option>
            <option value="price_desc">Giá cao đến thấp</option>
          </select>

          <div
            className="inline-flex shrink-0 rounded-xl border border-[#dfd5cc] bg-[#faf7f4] p-0.5"
            role="group"
            aria-label="Chế độ hiển thị"
          >
            <button
              type="button"
              onClick={() => pushPatch({ view: "grid" })}
              title="Dạng lưới"
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold transition sm:px-2.5 ${
                currentView === "grid"
                  ? "bg-white text-[#7c4a2d] shadow-2xs"
                  : "text-[#8c7a6b] hover:text-[#3e2723]"
              }`}
            >
              <GridViewIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Lưới</span>
            </button>
            <button
              type="button"
              onClick={() => pushPatch({ view: "list" })}
              title="Dạng danh sách"
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold transition sm:px-2.5 ${
                currentView === "list"
                  ? "bg-white text-[#7c4a2d] shadow-2xs"
                  : "text-[#8c7a6b] hover:text-[#3e2723]"
              }`}
            >
              <ListViewIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Danh sách</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Các chip bộ lọc đang áp dụng — bấm ✕ để gỡ từng bộ lọc */}
      {(appliedFilters.q || activeFilterCount > 0) && (
        <div className="animate-elade-fade-in flex flex-wrap items-center gap-2">
          {appliedFilters.q && (
            <button
              type="button"
              onClick={() => pushPatch({ q: undefined })}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f5ece4] px-3 py-1 text-xs font-semibold text-[#7c4a2d] hover:bg-[#ead9c8]"
            >
              <span>Từ khóa: {appliedFilters.q}</span>
              <CloseXIcon className="h-3 w-3" />
            </button>
          )}
          {activeCategoryName && (
            <button
              type="button"
              onClick={() => pushPatch({ category: undefined })}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f5ece4] px-3 py-1 text-xs font-semibold text-[#7c4a2d] hover:bg-[#ead9c8]"
            >
              <span>Danh mục: {activeCategoryName}</span>
              <CloseXIcon className="h-3 w-3" />
            </button>
          )}
          {activeBrandName && (
            <button
              type="button"
              onClick={() => pushPatch({ brand: undefined })}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f5ece4] px-3 py-1 text-xs font-semibold text-[#7c4a2d] hover:bg-[#ead9c8]"
            >
              <span>Hãng: {activeBrandName}</span>
              <CloseXIcon className="h-3 w-3" />
            </button>
          )}
          {appliedFilters.city && (
            <button
              type="button"
              onClick={() => pushPatch({ city: undefined })}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f5ece4] px-3 py-1 text-xs font-semibold text-[#7c4a2d] hover:bg-[#ead9c8]"
            >
              <span className="inline-flex items-center gap-1">
                <LocationPinIcon className="h-3.5 w-3.5" />
                <span>{appliedFilters.city}</span>
              </span>
              <CloseXIcon className="h-3 w-3" />
            </button>
          )}
          {appliedFilters.condition && (
            <button
              type="button"
              onClick={() => pushPatch({ condition: undefined })}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f5ece4] px-3 py-1 text-xs font-semibold text-[#7c4a2d] hover:bg-[#ead9c8]"
            >
              <span>{CONDITION_LABEL_VI[appliedFilters.condition]}</span>
              <CloseXIcon className="h-3 w-3" />
            </button>
          )}
          {(appliedFilters.minPrice !== undefined ||
            appliedFilters.maxPrice !== undefined) && (
            <button
              type="button"
              onClick={() => pushPatch({ minPrice: undefined, maxPrice: undefined })}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f5ece4] px-3 py-1 text-xs font-semibold text-[#7c4a2d] hover:bg-[#ead9c8]"
            >
              <span>
                Giá:{" "}
                {appliedFilters.minPrice !== undefined
                  ? `${appliedFilters.minPrice.toLocaleString("vi-VN")} ₫`
                  : "0 ₫"}{" "}
                –{" "}
                {appliedFilters.maxPrice !== undefined
                  ? `${appliedFilters.maxPrice.toLocaleString("vi-VN")} ₫`
                  : "Trở lên"}
              </span>
              <CloseXIcon className="h-3 w-3" />
            </button>
          )}
          {appliedFilters.allowExchange && (
            <button
              type="button"
              onClick={() => pushPatch({ allowExchange: undefined })}
              className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700 hover:bg-violet-200"
            >
              <span className="inline-flex items-center gap-1">
                <ExchangeSwapIcon className="h-3.5 w-3.5" />
                <span>Nhận trao đổi</span>
              </span>
              <CloseXIcon className="h-3 w-3" />
            </button>
          )}

          <button
            type="button"
            onClick={() => router.push("/listings")}
            className="text-xs font-bold text-[#8c7a6b] underline hover:text-[#3e2723]"
          >
            Xóa tất cả bộ lọc
          </button>
        </div>
      )}

      {/* 4. Modal Lọc Nâng Cao */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Bộ lọc nâng cao"
        description="Lọc thiết bị theo khoảng giá, danh mục, hãng, khu vực và tình trạng máy."
        size="md"
        footer={
          <>
            <Button variant="outline" size="md" onClick={handleResetModal}>
              Đặt lại
            </Button>
            <Button variant="primary" size="md" onClick={handleApplyModal}>
              Áp dụng bộ lọc
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          {/* Khoảng giá nhanh & nhập tay */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6b5e55]">
              Khoảng giá (VNĐ)
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRICE_PRESETS.map((preset) => {
                const selected =
                  draftMinPrice === (preset.min ? String(preset.min) : "") &&
                  draftMaxPrice === (preset.max ? String(preset.max) : "");
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setDraftMinPrice(preset.min ? String(preset.min) : "");
                      setDraftMaxPrice(preset.max ? String(preset.max) : "");
                    }}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      selected
                        ? "border-[#7c4a2d] bg-[#7c4a2d] text-white"
                        : "border-[#dfd5cc] bg-[#faf7f4] text-[#3e2723] hover:border-[#7c4a2d]"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <input
                type="number"
                min={0}
                step={100000}
                value={draftMinPrice}
                onChange={(e) => setDraftMinPrice(e.target.value)}
                placeholder="Giá tối thiểu"
                className="min-w-0 w-full rounded-xl border border-[#dfd5cc] px-3 py-2 text-sm text-[#222222] focus:border-[#7c4a2d] focus:outline-none"
              />
              <input
                type="number"
                min={0}
                step={100000}
                value={draftMaxPrice}
                onChange={(e) => setDraftMaxPrice(e.target.value)}
                placeholder="Giá tối đa"
                className="min-w-0 w-full rounded-xl border border-[#dfd5cc] px-3 py-2 text-sm text-[#222222] focus:border-[#7c4a2d] focus:outline-none"
              />
            </div>
          </div>

          {/* Khu vực */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#6b5e55]">
              Khu vực
            </label>
            <select
              value={draftCity}
              onChange={(e) => setDraftCity(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#dfd5cc] bg-white px-3 py-2 text-sm text-[#222222] focus:border-[#7c4a2d] focus:outline-none"
            >
              <option value="">Toàn quốc</option>
              {VIETNAM_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          {/* Danh mục & Thương hiệu */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#6b5e55]">
                Danh mục
              </label>
              <select
                value={draftCategory}
                onChange={(e) => setDraftCategory(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#dfd5cc] bg-white px-3 py-2 text-sm text-[#222222] focus:border-[#7c4a2d] focus:outline-none"
              >
                <option value="">Tất cả danh mục</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name} ({cat.activeCount})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#6b5e55]">
                Thương hiệu
              </label>
              <select
                value={draftBrand}
                onChange={(e) => setDraftBrand(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#dfd5cc] bg-white px-3 py-2 text-sm text-[#222222] focus:border-[#7c4a2d] focus:outline-none"
              >
                <option value="">Tất cả thương hiệu</option>
                {modalVisibleBrands.map((brand) => (
                  <option key={brand.id} value={brand.slug}>
                    {draftCategory === normalizedAppliedCategory
                      ? `${brand.name} (${brand.activeCount})`
                      : brand.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tình trạng thiết bị */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6b5e55]">
              Tình trạng thiết bị
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDraftCondition("")}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  draftCondition === ""
                    ? "border-[#7c4a2d] bg-[#7c4a2d] text-white"
                    : "border-[#dfd5cc] bg-[#faf7f4] text-[#3e2723]"
                }`}
              >
                Tất cả
              </button>
              {CONDITION_VALUES.map((cond) => (
                <button
                  key={cond}
                  type="button"
                  onClick={() => setDraftCondition(cond)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    draftCondition === cond
                      ? "border-[#7c4a2d] bg-[#7c4a2d] text-white"
                      : "border-[#dfd5cc] bg-[#faf7f4] text-[#3e2723]"
                  }`}
                >
                  {CONDITION_LABEL_VI[cond]}
                </button>
              ))}
            </div>
          </div>

          {/* Tùy chọn trao đổi */}
          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#e7dfd8] bg-[#faf7f4] px-4 py-3">
            <div>
              <p className="text-sm font-bold text-[#3e2723]">
                Chỉ hiển thị tin nhận trao đổi
              </p>
              <p className="text-xs text-[#6b5e55]">
                Lọc các thiết bị hỗ trợ giao lưu đổi máy trực tiếp
              </p>
            </div>
            <input
              type="checkbox"
              checked={draftAllowExchange}
              onChange={(e) => setDraftAllowExchange(e.target.checked)}
              className="h-4 w-4 accent-[#7c4a2d]"
            />
          </label>
        </div>
      </Modal>
    </div>
  );
}
