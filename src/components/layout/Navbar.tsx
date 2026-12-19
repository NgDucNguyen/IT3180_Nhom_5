"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BoxPackageIcon,
  ChatBubbleIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseXIcon,
  ExchangeSwapIcon,
  HandshakeIcon,
  HeartIcon,
  LocationPinIcon,
  LogoutIcon,
  MenuHamburgerIcon,
  SearchIcon,
  SettingsGearIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  UserProfileIcon,
} from "@/components/ui/Icons";
import { useAppSession } from "@/features/cart";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { ROLES, VIETNAM_CITIES } from "@/lib/constants";
import { Container } from "./Container";
import { EladeLogo } from "./EladeLogo";
import { NotificationBell } from "./NotificationBell";
import { ThemeToggle } from "./ThemeToggle";

export interface NavItem {
  label: string;
  href: string;
  badge?: string;
}

export const MAIN_NAV_ITEMS: NavItem[] = [
  { label: "Khám phá thiết bị", href: "/listings" },
  { label: "So sánh cấu hình", href: "/compare" },
  { label: "Tin đăng của tôi", href: "/seller/listings" },
  { label: "Yêu cầu mua", href: "/buyer/requests" },
  { label: "Đơn bán & Giao dịch", href: "/transactions" },
  { label: "Đề nghị Trao đổi", href: "/exchanges", badge: "Trao đổi" },
  { label: "Tin đã lưu", href: "/saved" },
  { label: "Trò chuyện", href: "/chat" },
  { label: "Quản trị hệ thống", href: "/admin" },
];

/**
 * Thanh điều hướng 2 trạng thái chuẩn sàn C2C Elade tông Nâu Ấm:
 * - Đầu trang chủ: hòa liền vào Hero Banner với logo và cụm nút tối bo tròn.
 * - Khi cuộn xuống hoặc ở trang con: chuyển mượt sang nền cố định với thanh tìm kiếm
 *   tích hợp bộ chọn khu vực ở trung tâm.
 */
export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authLoading, cartCount, logout } = useAppSession();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const [homeHeroHidden, setHomeHeroHidden] = useState(false);
  const [listingsFilterHidden, setListingsFilterHidden] = useState(false);

  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const cityMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setProfileMenuOpen(false);
    setCityMenuOpen(false);
    setDrawerOpen(false);
  }, [pathname]);

  // Đồng bộ bộ lọc thành phố & từ khóa từ URL trên trình duyệt
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    setSelectedCity(params.get("city") ?? "");
    if (pathname === "/listings") {
      setSearchQuery(params.get("q") ?? "");
    }
  }, [pathname]);

  // Poll nhẹ số tin nhắn chat chưa đọc khi đã đăng nhập (tắt trên /chat, bỏ qua ADMIN và khi tab ẩn)
  useEffect(() => {
    if (!user || user.role === ROLES.ADMIN) {
      setUnreadChatCount(0);
      return;
    }
    if (pathname === "/chat" || pathname.startsWith("/chat/")) {
      return;
    }

    let cancelled = false;
    let controller: AbortController | null = null;

    async function pollUnreadChat() {
      if (typeof document !== "undefined" && document.hidden) return;
      controller?.abort();
      controller = new AbortController();
      try {
        const res = await fetch("/api/conversations?summary=1", {
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok || cancelled) return;
        const payload = (await res.json()) as { data?: { totalUnread?: number } };
        if (!cancelled && typeof payload.data?.totalUnread === "number") {
          setUnreadChatCount(payload.data.totalUnread);
        }
      } catch {
        // Bỏ qua lỗi mạng tạm thời hoặc AbortError
      }
    }

    void pollUnreadChat();
    const timer = window.setInterval(() => {
      void pollUnreadChat();
    }, 8000);

    const handleVisibility = () => {
      if (!document.hidden) {
        void pollUnreadChat();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      controller?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [user, pathname]);

  // Đóng dropdown khi click ra ngoài hoặc nhấn Esc
  useEffect(() => {
    if (!profileMenuOpen && !cityMenuOpen && !drawerOpen) return;

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
      if (cityMenuRef.current && !cityMenuRef.current.contains(target)) {
        setCityMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
        setCityMenuOpen(false);
        setDrawerOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileMenuOpen, cityMenuOpen, drawerOpen]);

  const isActive = (href: string) => {
    if (href === "/listings") {
      return (
        pathname === "/listings" ||
        (pathname.startsWith("/listings/") && !pathname.startsWith("/listings/create"))
      );
    }
    if (href === "/saved") {
      return pathname === "/saved" || pathname === "/cart";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  function handleSearchSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (selectedCity) params.set("city", selectedCity);
    const qs = params.toString();
    router.push(qs ? `/listings?${qs}` : "/listings");
  }

  function handleSelectCity(city: string) {
    setSelectedCity(city);
    setCityMenuOpen(false);
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (city) params.set("city", city);
    const qs = params.toString();
    router.push(qs ? `/listings?${qs}` : "/listings");
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    const ok = await logout();
    setLoggingOut(false);
    setProfileMenuOpen(false);
    setDrawerOpen(false);
    if (ok) {
      router.replace("/login");
      router.refresh();
    }
  }

  const isAdmin = user?.role === ROLES.ADMIN;
  const isHomePage = pathname === "/";
  const isListingsPage = pathname === "/listings";
  const isAuthPage = pathname === "/login" || pathname === "/register";
  const isHeroOverlay = isHomePage && !homeHeroHidden;
  const showHeaderSearch =
    !isAuthPage &&
    (!isHomePage || homeHeroHidden) &&
    (!isListingsPage || listingsFilterHidden);

  // Trên trang chủ & trang Khám phá: chỉ hiện ô tìm kiếm trên Header khi khung tìm kiếm chính cuộn khuất khỏi đỉnh màn hình
  useEffect(() => {
    if (!isHomePage && !isListingsPage) {
      setHomeHeroHidden(false);
      setListingsFilterHidden(false);
      return;
    }

    const sentinelEl = isHomePage
      ? (document.getElementById("home-hero-search-sentinel") ??
        document.getElementById("home-hero-section"))
      : document.getElementById("listings-search-filter-sentinel");

    if (!sentinelEl) {
      setHomeHeroHidden(false);
      setListingsFilterHidden(false);
      return;
    }

    const updateHiddenState = (hidden: boolean) => {
      if (isHomePage) {
        setHomeHeroHidden(hidden);
      } else {
        setListingsFilterHidden(hidden);
      }
    };

    const syncVisibility = () => {
      const rect = sentinelEl.getBoundingClientRect();
      updateHiddenState(rect.bottom <= 68);
    };

    syncVisibility();

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        updateHiddenState(!entry.isIntersecting && entry.boundingClientRect.bottom <= 68);
      },
      {
        root: null,
        rootMargin: "-68px 0px 0px 0px",
        threshold: 0,
      },
    );

    observer.observe(sentinelEl);
    window.addEventListener("scroll", syncVisibility, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", syncVisibility);
    };
  }, [isHomePage, isListingsPage]);

  const visibleNavItems = MAIN_NAV_ITEMS.filter((item) => {
    if (item.href === "/admin") return isAdmin;
    if (
      item.href === "/seller/listings" ||
      item.href === "/buyer/requests" ||
      item.href === "/transactions" ||
      item.href === "/exchanges" ||
      item.href === "/saved" ||
      item.href === "/chat"
    ) {
      return !isAdmin;
    }
    return true;
  });

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-colors duration-500 ease-out ${
          isHeroOverlay
            ? "border-b border-transparent bg-transparent text-white shadow-none"
            : "border-b border-[#e7dfd8] bg-white/95 text-[#222222] shadow-2xs backdrop-blur-md"
        }`}
      >
        <Container>
          <div className="flex h-16 min-w-0 items-center gap-1.5 sm:gap-2.5">
            {/* Nút mở Drawer danh mục & điều hướng */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Mở menu điều hướng"
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                isHeroOverlay
                  ? "bg-[#1c1512]/80 text-white hover:bg-[#1c1512]"
                  : "text-[#3e2723] hover:bg-[#f6f4f2]"
              }`}
            >
              <MenuHamburgerIcon className="h-5 w-5" />
            </button>

            {/* Logo Elade (dạng viên nang tối trên Hero, tối giản khi cuộn xuống) */}
            <Link
              href="/"
              className={`group flex shrink-0 items-center transition focus:outline-none ${
                isHeroOverlay
                  ? "rounded-full bg-[#1c1512]/85 px-3 py-1 hover:bg-[#1c1512]"
                  : ""
              }`}
            >
              <EladeLogo
                size="sm"
                tone={isHeroOverlay ? "dark" : "light"}
              />
            </Link>

            {/* KHU VỰC TRUNG TÂM: Thanh tìm kiếm hợp nhất [Khu vực | Ô tìm | Nút tìm] khi cuộn xuống / ở trang con */}
            {!isAuthPage && (
              <div className="hidden min-w-0 flex-1 items-center justify-center sm:flex">
                <form
                  onSubmit={handleSearchSubmit}
                  role="search"
                  aria-hidden={!showHeaderSearch}
                  className={`elade-header-search-shell flex w-full ${
                    showHeaderSearch
                      ? "elade-header-search-visible overflow-visible"
                      : "elade-header-search-hidden overflow-hidden"
                  }`}
                >
                  <div className="relative flex w-full min-w-0 items-center gap-1.5 rounded-full border border-[#dfd5cc] bg-[#f6f4f2] py-1 pl-1.5 pr-1.5 transition-all duration-500 ease-out focus-within:border-[#7c4a2d] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#7c4a2d]/15">
                    {/* Tia sáng lướt qua riêng trong lớp clipped */}
                    {showHeaderSearch && (isHomePage || isListingsPage) && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
                      >
                        <span className="elade-header-search-sheen absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-amber-200/45 to-transparent" />
                      </span>
                    )}

                    {/* Bộ chọn Khu vực tích hợp bên trái thanh tìm kiếm (giống ảnh 2) */}
                    <div ref={cityMenuRef} className="relative hidden shrink-0 md:block">
                      <button
                        type="button"
                        tabIndex={showHeaderSearch ? 0 : -1}
                        onClick={() => setCityMenuOpen((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#e7dfd8] bg-white px-3 py-1.5 text-xs font-bold text-[#3e2723] transition hover:border-[#c8b6a6] hover:bg-[#faf7f4]"
                      >
                        <LocationPinIcon className="h-3.5 w-3.5 shrink-0 text-[#d98a2b]" />
                        <span className="max-w-28 truncate">
                          {selectedCity || "Toàn quốc"}
                        </span>
                        <ChevronDownIcon className="h-3.5 w-3.5 text-[#8c7a6b]" />
                      </button>

                      {cityMenuOpen && (
                        <div className="animate-elade-scale-in absolute left-0 z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-[#e7dfd8] bg-white py-1.5 shadow-xl">
                          <button
                            type="button"
                            onClick={() => handleSelectCity("")}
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
                              onClick={() => handleSelectCity(city)}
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

                    {/* Ô nhập từ khóa */}
                    <div className="flex min-w-0 flex-1 items-center gap-2 pl-1.5">
                      <SearchIcon className="h-4 w-4 shrink-0 text-[#8c7a6b]" />
                      <input
                        type="search"
                        tabIndex={showHeaderSearch ? 0 : -1}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Tìm sản phẩm..."
                        aria-label="Tìm kiếm thiết bị điện tử"
                        className="w-full bg-transparent text-xs text-[#222222] placeholder:text-[#8c7a6b] focus:outline-none sm:text-sm"
                      />
                    </div>

                    {/* Nút tìm kiếm tròn bên phải */}
                    <button
                      type="submit"
                      tabIndex={showHeaderSearch ? 0 : -1}
                      aria-label="Tìm kiếm"
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#7c4a2d] text-white transition-all duration-500 ease-out hover:bg-[#633922] active:scale-95 ${
                        showHeaderSearch ? "scale-100 rotate-0" : "scale-75 rotate-45"
                      }`}
                    >
                      <SearchIcon className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* CỤM TIỆN ÍCH BÊN PHẢI: Tim | Chuông | Liên hệ | Quản lý tin | Đăng tin | Avatar | Sáng/Tối */}
            <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
              {!isAuthPage && (
                <>
                  {/* 1. Tin đã lưu (Trái tim) — ẩn trên màn hình < sm để tránh tràn (đã có trong Drawer & Profile menu) */}
                  {!isAdmin && (
                    <Link
                      href="/saved"
                      title="Tin đã lưu"
                      aria-label={`Tin đã lưu${cartCount > 0 ? ` (${cartCount})` : ""}`}
                      className={`relative hidden h-9 w-9 items-center justify-center rounded-full transition sm:inline-flex ${
                        isHeroOverlay
                          ? isActive("/saved")
                            ? "bg-[#1c1512] text-amber-300 ring-1 ring-amber-300/30"
                            : "bg-[#1c1512]/80 text-white hover:bg-[#1c1512]"
                          : isActive("/saved")
                            ? "bg-[#f5ece4] text-[#7c4a2d]"
                            : "text-[#4a3e36] hover:bg-[#f6f4f2] hover:text-[#7c4a2d]"
                      }`}
                    >
                      <HeartIcon className="h-5 w-5" />
                      {cartCount > 0 && (
                        <span
                          className={`absolute -right-0.5 -top-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-[#7c4a2d] px-1 py-0.5 text-[10px] font-bold leading-none text-white ring-2 ${
                            isHeroOverlay ? "ring-[#5d3721]" : "ring-white"
                          }`}
                        >
                          {cartCount > 99 ? "99+" : cartCount}
                        </span>
                      )}
                    </Link>
                  )}

                  {/* 2. Chuông thông báo */}
                  {!authLoading && user && (
                    <NotificationBell userId={user.id} overlay={isHeroOverlay} />
                  )}

                  {/* 3. Liên hệ (Trò chuyện) — ẩn trên màn hình < sm để tránh tràn (đã có trong Drawer & Profile menu) */}
                  {!isAdmin && (
                    <Link
                      href={user ? "/chat" : "/login"}
                      title="Liên hệ / Trò chuyện"
                      aria-label={`Liên hệ${unreadChatCount > 0 ? ` (${unreadChatCount} chưa đọc)` : ""}`}
                      className={`relative hidden h-9 items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-bold transition sm:inline-flex sm:px-3 ${
                        isHeroOverlay
                          ? isActive("/chat")
                            ? "bg-[#1c1512] text-amber-300 ring-1 ring-amber-300/30"
                            : "bg-[#1c1512]/80 text-white hover:bg-[#1c1512]"
                          : isActive("/chat")
                            ? "border border-[#7c4a2d]/30 bg-[#f5ece4] text-[#7c4a2d]"
                            : "border border-[#e7dfd8] bg-[#faf7f4] text-[#3e2723] hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
                      }`}
                    >
                      <ChatBubbleIcon className="h-4 w-4 shrink-0" />
                      <span className="hidden md:inline">Liên hệ</span>
                      {unreadChatCount > 0 && (
                        <span
                          className={`absolute -right-0.5 -top-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-[#d0021b] px-1 py-0.5 text-[10px] font-bold leading-none text-white ring-2 ${
                            isHeroOverlay ? "ring-[#5d3721]" : "ring-white"
                          }`}
                        >
                          {unreadChatCount > 99 ? "99+" : unreadChatCount}
                        </span>
                      )}
                    </Link>
                  )}

                  {/* 4. Quản lý tin */}
                  {!isAdmin && (
                    <Link
                      href={user ? "/seller/listings" : "/login"}
                      className={`hidden h-9 items-center justify-center rounded-full px-3 text-xs font-bold transition lg:inline-flex ${
                        isHeroOverlay
                          ? isActive("/seller/listings")
                            ? "bg-[#1c1512] text-amber-300 ring-1 ring-amber-300/30"
                            : "bg-[#1c1512]/80 text-white hover:bg-[#1c1512]"
                          : isActive("/seller/listings")
                            ? "border border-[#7c4a2d]/30 bg-[#f5ece4] text-[#7c4a2d]"
                            : "border border-[#e7dfd8] bg-[#faf7f4] text-[#3e2723] hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
                      }`}
                    >
                      Quản lý tin
                    </Link>
                  )}

                  {/* 5. CTA Đăng tin (hoặc Quản trị với Admin) */}
                  {isAdmin ? (
                    <Link
                      href="/admin"
                      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-extrabold shadow-xs transition sm:px-4 ${
                        isHeroOverlay
                          ? "bg-[#1c1512]/90 text-amber-300 ring-1 ring-amber-300/30 hover:bg-[#1c1512]"
                          : "bg-[#3e2723] text-white hover:bg-[#2c1b18]"
                      }`}
                    >
                      <span>Quản trị</span>
                    </Link>
                  ) : (
                    <Link
                      href={user ? "/listings/create" : "/login"}
                      className={`inline-flex h-9 shrink-0 items-center justify-center rounded-full px-3 text-xs font-extrabold shadow-xs transition sm:px-4 ${
                        isHeroOverlay
                          ? "bg-[#1c1512]/90 text-amber-300 ring-1 ring-amber-300/30 hover:bg-[#1c1512]"
                          : "bg-[#7c4a2d] text-white hover:bg-[#633922]"
                      }`}
                    >
                      Đăng tin
                    </Link>
                  )}

                  {/* 6. Tài khoản gọn [Avatar ▾] / Đăng nhập */}
                  {authLoading ? (
                    <span className="h-9 w-14 animate-pulse rounded-full bg-[#efeae6]/60" />
                  ) : user ? (
                    <div ref={profileMenuRef} className="relative">
                      <button
                        type="button"
                        onClick={() => setProfileMenuOpen((prev) => !prev)}
                        aria-expanded={profileMenuOpen}
                        aria-haspopup="menu"
                        title={user.fullName}
                        className={`inline-flex h-9 items-center gap-1 rounded-full py-1 pl-1 pr-2 text-xs font-semibold transition ${
                          isHeroOverlay
                            ? "bg-[#1c1512]/80 text-white hover:bg-[#1c1512]"
                            : "border border-[#e7dfd8] bg-[#faf7f4] text-[#3e2723] hover:border-[#c8b6a6] hover:bg-[#f5ece4]"
                        }`}
                      >
                        <UserAvatar
                          userId={user.id}
                          fullName={user.fullName}
                          avatarUrl={user.avatarUrl}
                          className="h-7 w-7 text-xs"
                        />
                        <ChevronDownIcon
                          className={`h-3.5 w-3.5 ${
                            isHeroOverlay ? "text-white/80" : "text-[#8c7a6b]"
                          }`}
                        />
                      </button>

                      {profileMenuOpen && (
                        <div
                          role="menu"
                          className="animate-elade-scale-in absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-[#e7dfd8] bg-white shadow-2xl ring-1 ring-black/5"
                        >
                          <div className="border-b border-[#efeae6] bg-[#faf7f4] px-4 py-3">
                            <p className="truncate text-sm font-bold text-[#222222]">
                              {user.fullName}
                            </p>
                            <p className="truncate text-[11px] text-[#6b5e55]">
                              {user.email}
                            </p>
                          </div>

                          <div className="py-1.5 text-xs">
                            {!isAdmin && (
                              <Link
                                href={`/users/${user.id}`}
                                role="menuitem"
                                className="flex items-center gap-2.5 px-4 py-2 font-medium text-[#3e2723] transition hover:bg-[#faf7f4]"
                              >
                                <UserProfileIcon className="h-4 w-4 text-[#7c4a2d]" />
                                <span>Trang cá nhân &amp; Đánh giá</span>
                              </Link>
                            )}
                            <Link
                              href="/profile"
                              role="menuitem"
                              className="flex items-center gap-2.5 px-4 py-2 font-medium text-[#3e2723] transition hover:bg-[#faf7f4]"
                            >
                              <SettingsGearIcon className="h-4 w-4 text-[#7c4a2d]" />
                              <span>Cài đặt tài khoản</span>
                            </Link>

                            {!isAdmin ? (
                              <>
                                <div className="my-1 border-t border-[#f2ece7]" />
                                <Link
                                  href="/seller/listings"
                                  role="menuitem"
                                  className="flex items-center gap-2.5 px-4 py-2 font-medium text-[#3e2723] transition hover:bg-[#faf7f4]"
                                >
                                  <BoxPackageIcon className="h-4 w-4 text-[#7c4a2d]" />
                                  <span>Quản lý tin đăng</span>
                                </Link>
                                <Link
                                  href="/buyer/requests"
                                  role="menuitem"
                                  className="flex items-center gap-2.5 px-4 py-2 font-medium text-[#3e2723] transition hover:bg-[#faf7f4]"
                                >
                                  <ShoppingBagIcon className="h-4 w-4 text-[#7c4a2d]" />
                                  <span>Yêu cầu mua của tôi</span>
                                </Link>
                                <Link
                                  href="/transactions"
                                  role="menuitem"
                                  className="flex items-center gap-2.5 px-4 py-2 font-medium text-[#3e2723] transition hover:bg-[#faf7f4]"
                                >
                                  <HandshakeIcon className="h-4 w-4 text-[#7c4a2d]" />
                                  <span>Đơn bán &amp; Giao dịch</span>
                                </Link>
                                <Link
                                  href="/exchanges"
                                  role="menuitem"
                                  className="flex items-center gap-2.5 px-4 py-2 font-medium text-[#3e2723] transition hover:bg-[#faf7f4]"
                                >
                                  <ExchangeSwapIcon className="h-4 w-4 text-violet-600" />
                                  <span>Đề nghị Trao đổi</span>
                                </Link>
                                <Link
                                  href="/saved"
                                  role="menuitem"
                                  className="flex items-center justify-between px-4 py-2 font-medium text-[#3e2723] transition hover:bg-[#faf7f4]"
                                >
                                  <span className="flex items-center gap-2.5">
                                    <HeartIcon filled className="h-4 w-4 text-rose-500" />
                                    <span>Tin đã lưu</span>
                                  </span>
                                  {cartCount > 0 && (
                                    <span className="rounded-full bg-[#f5ece4] px-2 py-0.5 text-[10px] font-bold text-[#7c4a2d]">
                                      {cartCount}
                                    </span>
                                  )}
                                </Link>
                                <Link
                                  href="/chat"
                                  role="menuitem"
                                  className="flex items-center justify-between px-4 py-2 font-medium text-[#3e2723] transition hover:bg-[#faf7f4]"
                                >
                                  <span className="flex items-center gap-2.5">
                                    <ChatBubbleIcon className="h-4 w-4 text-[#7c4a2d]" />
                                    <span>Trò chuyện</span>
                                  </span>
                                  {unreadChatCount > 0 && (
                                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-[#d0021b]">
                                      {unreadChatCount}
                                    </span>
                                  )}
                                </Link>
                              </>
                            ) : (
                              <Link
                                href="/admin"
                                role="menuitem"
                                className="flex items-center gap-2.5 px-4 py-2 font-semibold text-[#7c4a2d] transition hover:bg-[#faf7f4]"
                              >
                                <ShieldCheckIcon className="h-4 w-4 text-[#7c4a2d]" />
                                <span>Bảng điều khiển Quản trị</span>
                              </Link>
                            )}

                            <div className="my-1 border-t border-[#f2ece7]" />
                            <button
                              type="button"
                              role="menuitem"
                              disabled={loggingOut}
                              onClick={handleLogout}
                              className="flex w-full items-center gap-2.5 px-4 py-2 text-left font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60"
                            >
                              <LogoutIcon className="h-4 w-4 text-rose-600" />
                              <span>{loggingOut ? "Đang đăng xuất..." : "Đăng xuất"}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <Link
                      href="/login"
                      className={`inline-flex h-9 items-center rounded-full px-3.5 text-xs font-bold transition ${
                        isHeroOverlay
                          ? "bg-[#1c1512]/80 text-white hover:bg-[#1c1512]"
                          : "border border-[#e7dfd8] bg-white text-[#3e2723] hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
                      }`}
                    >
                      Đăng nhập
                    </Link>
                  )}
                </>
              )}

              {/* 7. Nút chuyển chế độ Sáng / Tối */}
              <ThemeToggle overlay={isHeroOverlay} />
            </div>
          </div>

          {/* Thanh tìm kiếm phụ cho điện thoại nhỏ — đóng mở mềm hai chiều */}
          <div
            className={`grid transition-all duration-500 ease-out sm:hidden ${
              showHeaderSearch
                ? "grid-rows-[1fr] pb-2.5 opacity-100"
                : "grid-rows-[0fr] pb-0 opacity-0 pointer-events-none"
            }`}
          >
            <div className="overflow-hidden">
              <form onSubmit={handleSearchSubmit} role="search">
                <div className="flex items-center rounded-full border border-[#dfd5cc] bg-[#f6f4f2] py-1 pl-3.5 pr-1">
                  <input
                    type="search"
                    tabIndex={showHeaderSearch ? 0 : -1}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm sản phẩm..."
                    aria-label="Tìm kiếm thiết bị"
                    className="w-full bg-transparent text-xs text-[#222222] placeholder:text-[#8c7a6b] focus:outline-none"
                  />
                  <button
                    type="submit"
                    tabIndex={showHeaderSearch ? 0 : -1}
                    aria-label="Tìm kiếm"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#7c4a2d] text-white"
                  >
                    <SearchIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </Container>
      </header>

      {/* Slide-over Navigation Drawer (Hamburger menu) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="animate-elade-fade-in fixed inset-0 bg-black/40 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="animate-elade-slide-in-left relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#efeae6] px-5 py-4">
              <EladeLogo size="sm" tone="light" />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Đóng menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#6b5e55] hover:bg-[#f6f4f2]"
              >
                <CloseXIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-4">
              <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-[#8c7a6b]">
                Điều hướng nhanh
              </p>
              <nav className="mt-2 space-y-1">
                {visibleNavItems.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                        active
                          ? "bg-[#f5ece4] text-[#7c4a2d]"
                          : "text-[#3e2723] hover:bg-[#faf7f4]"
                      }`}
                    >
                      <span>{item.label}</span>
                      {item.badge && (
                        <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>

              {/* Khu vực nhanh trong Drawer cho Mobile */}
              <div className="mt-6 border-t border-[#efeae6] pt-4">
                <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-[#8c7a6b]">
                  Lọc theo khu vực
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5 px-2">
                  <button
                    type="button"
                    onClick={() => handleSelectCity("")}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      selectedCity === ""
                        ? "bg-[#7c4a2d] text-white"
                        : "bg-[#f6f4f2] text-[#3e2723] hover:bg-[#efeae6]"
                    }`}
                  >
                    Toàn quốc
                  </button>
                  {VIETNAM_CITIES.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => handleSelectCity(city)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        selectedCity === city
                          ? "bg-[#7c4a2d] text-white"
                          : "bg-[#f6f4f2] text-[#3e2723] hover:bg-[#efeae6]"
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-[#efeae6] p-4">
              {user ? (
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href="/profile"
                    className="min-w-0 flex-1 truncate text-xs font-bold text-[#3e2723] hover:text-[#7c4a2d]"
                  >
                    {user.fullName}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Đăng xuất
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    className="rounded-xl border border-[#e7dfd8] py-2 text-center text-xs font-bold text-[#3e2723]"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-xl bg-[#7c4a2d] py-2 text-center text-xs font-bold text-white"
                  >
                    Đăng ký
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
