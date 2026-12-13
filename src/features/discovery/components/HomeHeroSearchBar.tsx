"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  CheckIcon,
  ChevronDownIcon,
  LocationPinIcon,
  SearchIcon,
} from "@/components/ui/Icons";
import { VIETNAM_CITIES } from "@/lib/constants";

/**
 * Thanh tìm kiếm nổi nằm vắt ngang mép dưới Hero Banner trang chủ:
 * [Icon tìm kiếm + Ô nhập từ khóa] | [Bộ chọn khu vực] | [Nút Tìm kiếm].
 */
export function HomeHeroSearchBar() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [cityOpen, setCityOpen] = useState(false);
  const cityRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!cityOpen) return;
    function handlePointerDown(event: MouseEvent) {
      if (cityRef.current && !cityRef.current.contains(event.target as Node)) {
        setCityOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setCityOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [cityOpen]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (selectedCity) params.set("city", selectedCity);
    const qs = params.toString();
    router.push(qs ? `/listings?${qs}` : "/listings");
  }

  return (
    <div
      id="home-hero-search-sentinel"
      className="relative z-20 mx-auto -mt-8 max-w-4xl px-4 sm:px-6"
    >
      <form
        onSubmit={handleSubmit}
        role="search"
        className="flex flex-col gap-2 rounded-2xl border border-[#e7dfd8] bg-white p-2 shadow-xl sm:flex-row sm:items-center sm:gap-2.5 sm:p-2.5"
      >
        {/* Ô nhập từ khóa */}
        <div className="flex flex-1 items-center gap-2.5 px-3 py-1.5">
          <SearchIcon className="h-5 w-5 shrink-0 text-[#8c7a6b]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm sản phẩm..."
            aria-label="Tìm kiếm thiết bị điện tử"
            className="w-full bg-transparent text-sm text-[#222222] placeholder:text-[#8c7a6b] focus:outline-none"
          />
        </div>

        {/* Bộ chọn khu vực tích hợp ngay trong thanh tìm kiếm */}
        <div ref={cityRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setCityOpen((prev) => !prev)}
            aria-expanded={cityOpen}
            aria-haspopup="listbox"
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#e7dfd8] bg-[#faf7f4] px-3.5 py-2.5 text-xs font-bold text-[#3e2723] transition hover:border-[#c8b6a6] hover:bg-[#f5ece4] sm:w-auto sm:min-w-40"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <LocationPinIcon className="h-4 w-4 shrink-0 text-[#d98a2b]" />
              <span className="truncate">{selectedCity || "Toàn quốc"}</span>
            </span>
            <ChevronDownIcon className="h-3.5 w-3.5 shrink-0 text-[#8c7a6b]" />
          </button>

          {cityOpen && (
            <div
              role="listbox"
              className="animate-elade-scale-in absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-[#e7dfd8] bg-white py-1.5 shadow-2xl"
            >
              <button
                type="button"
                role="option"
                aria-selected={selectedCity === ""}
                onClick={() => {
                  setSelectedCity("");
                  setCityOpen(false);
                }}
                className={`flex w-full items-center justify-between px-4 py-2 text-left text-xs font-medium transition hover:bg-[#faf7f4] ${
                  selectedCity === ""
                    ? "bg-[#f5ece4] font-bold text-[#7c4a2d]"
                    : "text-[#3e2723]"
                }`}
              >
                <span>Toàn quốc</span>
                {selectedCity === "" && (
                  <CheckIcon className="h-3.5 w-3.5 text-[#7c4a2d]" />
                )}
              </button>
              {VIETNAM_CITIES.map((city) => (
                <button
                  key={city}
                  type="button"
                  role="option"
                  aria-selected={selectedCity === city}
                  onClick={() => {
                    setSelectedCity(city);
                    setCityOpen(false);
                  }}
                  className={`flex w-full items-center justify-between px-4 py-2 text-left text-xs font-medium transition hover:bg-[#faf7f4] ${
                    selectedCity === city
                      ? "bg-[#f5ece4] font-bold text-[#7c4a2d]"
                      : "text-[#3e2723]"
                  }`}
                >
                  <span>{city}</span>
                  {selectedCity === city && (
                    <CheckIcon className="h-3.5 w-3.5 text-[#7c4a2d]" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Nút Tìm kiếm */}
        <button
          type="submit"
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#7c4a2d] px-6 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#633922] active:scale-[0.98]"
        >
          Tìm kiếm
        </button>
      </form>
    </div>
  );
}
