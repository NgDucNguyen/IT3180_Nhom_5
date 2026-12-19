"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Button,
  Input,
  Modal,
  Select,
  Textarea,
  formatPriceVnd,
  type SelectOption,
} from "@/components/ui";
import {
  ChatBubbleIcon,
  CheckIcon,
  ExchangeSwapIcon,
  FlagReportIcon,
  HeartIcon,
  PhoneIcon,
  ShareLinkIcon,
  ShoppingBagIcon,
} from "@/components/ui/Icons";
import { useAppSession } from "@/features/cart";
import { openChatPopup } from "@/features/chat/events";
import { ROLES } from "@/lib/constants";

const REPORT_REASON_OPTIONS: SelectOption[] = [
  { value: "FRAUD", label: "Dấu hiệu lừa đảo / chiếm đoạt" },
  { value: "COUNTERFEIT", label: "Hàng giả / hàng nhái không rõ nguồn gốc" },
  { value: "WRONG_SPECS", label: "Thông số kỹ thuật sai lệch thực tế" },
  { value: "SPAM", label: "Tin rác / trùng lặp nhiều lần" },
  { value: "OTHER", label: "Lý do vi phạm khác" },
];

export interface ListingActionSlotsProps {
  listingId: string;
  listingTitle: string;
  listingThumbnail?: string;
  price: number;
  allowExchange: boolean;
  exchangePreference: string | null;
  isAvailableForDeal: boolean;
  sellerId?: string;
  sellerName: string;
  sellerPhone?: string | null;
  sellerPhoneMasked?: string | null;
  purchaseSlot?: ReactNode;
  onPurchaseAction?: () => void;
  exchangeSlot?: ReactNode;
  onExchangeAction?: () => void;
  reportSlot?: ReactNode;
  onReportAction?: () => void;
}

type ActiveSlotModal = "purchase" | "exchange" | "report" | null;

interface OwnExchangeOption {
  id: string;
  title: string;
  price: number;
}

function maskPhone(phone: string): string {
  const clean = phone.trim();
  if (clean.length <= 4) return clean;
  return `${clean.slice(0, Math.min(6, clean.length - 4))}****`;
}

/**
 * Cụm hành động giao dịch tông Nâu Ấm trên trang chi tiết (/listings/[id]):
 * - Hiện số điện thoại ẩn (bấm để xem & sao chép)
 * - Chat trực tiếp & Gửi tin nhắn nhanh 1 chạm
 * - Gửi yêu cầu mua / trả giá
 * - Đề nghị trao đổi thiết bị
 * - Lưu tin (Trái tim) / Chia sẻ / Báo cáo vi phạm
 */
export function ListingActionSlots({
  listingId,
  listingTitle,
  listingThumbnail,
  price,
  allowExchange,
  exchangePreference,
  isAvailableForDeal,
  sellerId,
  sellerName,
  sellerPhone,
  sellerPhoneMasked,
  purchaseSlot,
  onPurchaseAction,
  exchangeSlot,
  onExchangeAction,
  reportSlot,
  onReportAction,
}: ListingActionSlotsProps) {
  const router = useRouter();
  const { user, authLoading, cartListingIds, addToCart, removeFromCart } =
    useAppSession();

  const [activeSlot, setActiveSlot] = useState<ActiveSlotModal>(null);
  const [revealedPhone, setRevealedPhone] = useState<string | null>(null);
  const [loadingPhone, setLoadingPhone] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const displayMaskedPhone =
    sellerPhoneMasked ?? (sellerPhone ? maskPhone(sellerPhone) : null);

  const [startingChat, setStartingChat] = useState(false);
  const [chatError, setChatError] = useState("");

  const [cartPending, setCartPending] = useState(false);
  const [cartNotice, setCartNotice] = useState<string>("");

  const [offeredPriceInput, setOfferedPriceInput] = useState<string>(String(price));
  const [purchaseMessage, setPurchaseMessage] = useState("");
  const [ownListings, setOwnListings] = useState<OwnExchangeOption[]>([]);
  const [loadingOwn, setLoadingOwn] = useState(false);
  const [offeredListingId, setOfferedListingId] = useState("");
  const [cashTopUpInput, setCashTopUpInput] = useState<string>("0");
  const [exchangeMessage, setExchangeMessage] = useState("");
  const [reportReason, setReportReason] = useState<string>("FRAUD");
  const [reportDescription, setReportDescription] = useState("");

  const [pending, setPending] = useState(false);
  const [modalError, setModalError] = useState("");
  const [successNotice, setSuccessNotice] = useState<{
    message: string;
    href: string;
    linkLabel: string;
  } | null>(null);

  const isAdmin = user?.role === ROLES.ADMIN;
  const isOwnListing = Boolean(user && sellerId && user.id === sellerId);
  const isSaved = cartListingIds.has(listingId);

  useEffect(() => {
    if (activeSlot !== "exchange" || !user) return;
    let cancelled = false;
    setLoadingOwn(true);
    fetch("/api/exchange-offers?includeOwn=true", {
      credentials: "same-origin",
      cache: "no-store",
    })
      .then((res) => res.json())
      .then((body: { data?: { ownListings?: OwnExchangeOption[] } }) => {
        if (cancelled) return;
        const rows = body.data?.ownListings ?? [];
        setOwnListings(rows);
        if (rows[0]) setOfferedListingId(rows[0].id);
      })
      .catch(() => {
        if (!cancelled) setOwnListings([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingOwn(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeSlot, user]);

  async function handleStartChat() {
    if (startingChat || isOwnListing || !isAvailableForDeal) return;
    if (!user) {
      router.push("/login");
      return;
    }
    setStartingChat(true);
    setChatError("");
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId }),
      });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const body = (await res.json()) as {
        data?: { conversation?: { id: string } };
        error?: { message?: string };
      };
      if (!res.ok || !body.data?.conversation?.id) {
        setChatError(body.error?.message ?? "Không thể mở cuộc trò chuyện lúc này.");
        return;
      }
      // Mở pop-up trò chuyện nổi góc dưới bên trái kèm thẻ "Tư vấn sản phẩm"
      openChatPopup({
        conversationId: body.data.conversation.id,
        attachedListing: {
          id: listingId,
          title: listingTitle,
          price,
          thumbnail: listingThumbnail ?? "/images/placeholder-device.svg",
        },
      });
    } catch {
      setChatError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setStartingChat(false);
    }
  }

  async function handleToggleSaved() {
    if (cartPending || isOwnListing || (!isAvailableForDeal && !isSaved)) return;
    setCartPending(true);
    setCartNotice("");

    const result = isSaved
      ? await removeFromCart(listingId)
      : await addToCart(listingId);

    setCartPending(false);

    if (result.unauthenticated) {
      router.push("/login");
      return;
    }
    if (!result.ok) {
      setCartNotice(result.message || "Không thể cập nhật tin đã lưu.");
      return;
    }
    setCartNotice(isSaved ? "Đã bỏ lưu tin này." : "Đã lưu tin vào danh sách yêu thích.");
  }

  async function handleRevealOrCopyPhone() {
    if (!displayMaskedPhone || loadingPhone) return;
    if (revealedPhone) {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        void navigator.clipboard.writeText(revealedPhone);
        setCopiedPhone(true);
        window.setTimeout(() => setCopiedPhone(false), 2000);
      }
      return;
    }

    if (sellerPhone) {
      setRevealedPhone(sellerPhone);
      return;
    }

    if (!user) {
      router.push("/login");
      return;
    }

    setLoadingPhone(true);
    setChatError("");
    try {
      const res = await fetch(`/api/listings/${listingId}/contact`, {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const body = (await res.json()) as {
        data?: { phone?: string | null };
        error?: { message?: string };
      };
      if (!res.ok || !body.data?.phone) {
        setChatError(
          body.error?.message ?? "Không thể tải số điện thoại người bán lúc này.",
        );
        return;
      }
      setRevealedPhone(body.data.phone);
    } catch {
      setChatError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoadingPhone(false);
    }
  }

  function handleShareLink() {
    if (typeof window !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    }
  }

  function openModal(slot: ActiveSlotModal) {
    if (slot === "purchase" && onPurchaseAction) {
      onPurchaseAction();
      return;
    }
    if (slot === "exchange" && onExchangeAction) {
      onExchangeAction();
      return;
    }
    if (slot === "report" && onReportAction) {
      onReportAction();
      return;
    }
    if (!user) {
      router.push("/login");
      return;
    }
    setModalError("");
    setActiveSlot(slot);
  }

  async function submitPurchaseRequest() {
    if (pending) return;
    setPending(true);
    setModalError("");
    try {
      const response = await fetch("/api/purchase-requests", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          offeredPrice: Number(offeredPriceInput || price),
          message: purchaseMessage,
        }),
      });
      const body = (await response.json()) as {
        error?: { message?: string };
      };
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        setModalError(body.error?.message ?? "Không thể gửi yêu cầu mua.");
        return;
      }
      setActiveSlot(null);
      setPurchaseMessage("");
      setSuccessNotice({
        message: "Đã gửi yêu cầu mua tới người bán thành công!",
        href: "/buyer/requests",
        linkLabel: "Theo dõi Yêu cầu mua →",
      });
    } catch {
      setModalError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }

  async function submitExchangeOffer() {
    if (pending) return;
    if (!offeredListingId) {
      setModalError("Vui lòng chọn một thiết bị đang mở bán của bạn để đổi.");
      return;
    }
    setPending(true);
    setModalError("");
    try {
      const response = await fetch("/api/exchange-offers", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetListingId: listingId,
          offeredListingId,
          cashTopUp: Number(cashTopUpInput || 0),
          message: exchangeMessage,
        }),
      });
      const body = (await response.json()) as {
        error?: { message?: string };
      };
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        setModalError(body.error?.message ?? "Không thể gửi đề nghị trao đổi.");
        return;
      }
      setActiveSlot(null);
      setExchangeMessage("");
      setCashTopUpInput("0");
      setSuccessNotice({
        message: "Đã gửi đề nghị trao đổi tới người bán thành công!",
        href: "/exchanges",
        linkLabel: "Xem Đề nghị Trao đổi →",
      });
    } catch {
      setModalError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }

  async function submitReport() {
    if (pending) return;
    setPending(true);
    setModalError("");
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          reason: reportReason,
          description: reportDescription,
        }),
      });
      const body = (await response.json()) as {
        error?: { message?: string };
      };
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        setModalError(body.error?.message ?? "Không thể gửi báo cáo vi phạm.");
        return;
      }
      setActiveSlot(null);
      setReportDescription("");
      setSuccessNotice({
        message: "Cảm ơn bạn đã báo cáo. Quản trị viên sẽ kiểm tra tin đăng này.",
        href: "/listings",
        linkLabel: "Tiếp tục khám phá →",
      });
    } catch {
      setModalError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }

  if (isAdmin) {
    return (
      <div className="rounded-2xl border border-[#e7dfd8] bg-[#faf7f4] p-4 text-center">
        <p className="text-xs font-semibold text-[#57493f]">
          Bạn đang xem ở chế độ Quản trị viên.
        </p>
        <Link
          href="/admin"
          className="mt-2.5 inline-flex items-center justify-center rounded-xl bg-[#3e2723] px-4 py-2 text-xs font-bold text-white hover:bg-[#7c4a2d]"
        >
          Quay lại Bảng điều khiển Quản trị →
        </Link>
      </div>
    );
  }

  if (isOwnListing) {
    return (
      <div className="space-y-3 rounded-2xl border border-[#e7dfd8] bg-[#faf7f4] p-4">
        <p className="text-xs font-bold text-[#3e2723]">Tin đăng của bạn</p>
        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/seller/listings"
            className="inline-flex items-center justify-center rounded-xl bg-[#7c4a2d] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#633922]"
          >
            Quản lý tin đăng
          </Link>
          <Link
            href="/transactions"
            className="inline-flex items-center justify-center rounded-xl border border-[#d8cec5] bg-white px-3 py-2 text-xs font-bold text-[#3e2723] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
          >
            Xem đơn nhận được
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {successNotice && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
          <p className="inline-flex items-center gap-1.5 font-bold">
            <CheckIcon className="h-4 w-4 shrink-0" />
            <span>{successNotice.message}</span>
          </p>
          <Link
            href={successNotice.href}
            className="mt-1.5 inline-block font-bold text-emerald-700 underline hover:text-emerald-800"
          >
            {successNotice.linkLabel}
          </Link>
        </div>
      )}

      {/* Nút hành động chính: Hiện số điện thoại + Chat */}
      <div className="grid grid-cols-2 gap-2.5">
        {displayMaskedPhone ? (
          <button
            type="button"
            disabled={loadingPhone}
            onClick={() => void handleRevealOrCopyPhone()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#7c4a2d] bg-white px-3 py-2.5 text-xs font-extrabold text-[#7c4a2d] transition hover:bg-[#f5ece4] disabled:opacity-60"
          >
            <PhoneIcon className="h-4 w-4 shrink-0" />
            <span>
              {loadingPhone
                ? "Đang tải SĐT..."
                : copiedPhone
                  ? "Đã sao chép!"
                  : revealedPhone
                    ? revealedPhone
                    : `Hiện số ${displayMaskedPhone}`}
            </span>
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#e7dfd8] bg-[#faf7f4] px-3 py-2.5 text-xs font-semibold text-[#9a897c]"
          >
            <PhoneIcon className="h-4 w-4 shrink-0" />
            <span>Chưa có SĐT</span>
          </button>
        )}

        <Button
          variant="primary"
          size="md"
          disabled={startingChat || authLoading || !isAvailableForDeal}
          onClick={() => void handleStartChat()}
          className="py-2.5 text-xs font-extrabold"
        >
          <ChatBubbleIcon className="h-4 w-4 shrink-0" />
          <span>{startingChat ? "Đang mở..." : "Chat với người bán"}</span>
        </Button>
      </div>

      {/* Gửi yêu cầu mua + Đề nghị trao đổi */}
      <div className="space-y-2">
        {purchaseSlot ?? (
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            disabled={!isAvailableForDeal || authLoading}
            onClick={() => openModal("purchase")}
          >
            <ShoppingBagIcon className="h-4 w-4 shrink-0" />
            <span>
              {isAvailableForDeal
                ? "Gửi yêu cầu mua / Trả giá"
                : "Thiết bị hiện không còn nhận đơn"}
            </span>
          </Button>
        )}

        {allowExchange &&
          (exchangeSlot ?? (
            <Button
              variant="exchange"
              size="lg"
              fullWidth
              disabled={!isAvailableForDeal || authLoading}
              onClick={() => openModal("exchange")}
            >
              <ExchangeSwapIcon className="h-4 w-4 shrink-0" />
              <span>Đề nghị trao đổi thiết bị</span>
            </Button>
          ))}
      </div>

      {chatError && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {chatError}
        </p>
      )}

      {/* Thanh hành động phụ: Lưu tin + Chia sẻ + Báo cáo */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#efeae6] pt-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={cartPending || (!isAvailableForDeal && !isSaved)}
            onClick={() => void handleToggleSaved()}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
              isSaved
                ? "border-rose-200 bg-rose-50 text-[#d0021b]"
                : "border-[#dfd5cc] bg-white text-[#57493f] hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
            }`}
          >
            <HeartIcon filled={isSaved} className="h-3.5 w-3.5 shrink-0" />
            <span>{isSaved ? "Đã lưu" : "Lưu tin"}</span>
          </button>

          <button
            type="button"
            onClick={handleShareLink}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd5cc] bg-white px-3 py-1.5 text-xs font-bold text-[#57493f] transition hover:border-[#7c4a2d] hover:text-[#7c4a2d]"
          >
            <ShareLinkIcon className="h-3.5 w-3.5 shrink-0" />
            <span>{copiedLink ? "Đã chép link" : "Chia sẻ"}</span>
          </button>
        </div>

        {reportSlot ?? (
          <button
            type="button"
            onClick={() => openModal("report")}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#8c7a6b] transition hover:bg-rose-50 hover:text-rose-600"
          >
            <FlagReportIcon className="h-3.5 w-3.5 shrink-0" />
            <span>Báo cáo tin</span>
          </button>
        )}
      </div>

      {cartNotice && (
        <p className="text-xs font-medium text-[#7c4a2d]">{cartNotice}</p>
      )}

      {/* Modal Gửi yêu cầu mua */}
      <Modal
        open={activeSlot === "purchase"}
        onClose={() => setActiveSlot(null)}
        title="Gửi yêu cầu mua thiết bị"
        description={`Gửi đề nghị mua "${listingTitle}" tới người bán ${sellerName}.`}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setActiveSlot(null)}>
              Hủy
            </Button>
            <Button
              variant="primary"
              disabled={pending}
              onClick={() => void submitPurchaseRequest()}
            >
              {pending ? "Đang gửi..." : "Xác nhận gửi yêu cầu"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-[#faf7f4] p-3 text-xs text-[#57493f]">
            Giá niêm yết hiện tại:{" "}
            <strong className="font-extrabold text-[#d0021b]">
              {formatPriceVnd(price)}
            </strong>
          </div>

          <Input
            label="Giá đề nghị của bạn (VNĐ)"
            type="number"
            min={0}
            step={100000}
            value={offeredPriceInput}
            onChange={(e) => setOfferedPriceInput(e.target.value)}
            helperText="Để nguyên giá niêm yết hoặc nhập mức giá bạn muốn thương lượng."
          />

          <Textarea
            label="Lời nhắn cho người bán"
            rows={3}
            value={purchaseMessage}
            onChange={(e) => setPurchaseMessage(e.target.value)}
            placeholder="Ví dụ: Mình muốn hẹn xem máy trực tiếp chiều nay tại quán cà phê gần khu vực bạn..."
          />

          {modalError && (
            <p role="alert" className="text-xs font-semibold text-rose-600">
              {modalError}
            </p>
          )}
        </div>
      </Modal>

      {/* Modal Đề nghị trao đổi */}
      <Modal
        open={activeSlot === "exchange"}
        onClose={() => setActiveSlot(null)}
        title="Đề nghị trao đổi thiết bị"
        description={`Chọn một thiết bị đang mở bán của bạn để đổi lấy "${listingTitle}".`}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setActiveSlot(null)}>
              Hủy
            </Button>
            <Button
              variant="exchange"
              disabled={pending || ownListings.length === 0}
              onClick={() => void submitExchangeOffer()}
            >
              {pending ? "Đang gửi..." : "Gửi đề nghị trao đổi"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {exchangePreference && (
            <div className="rounded-xl border border-violet-200 bg-violet-50 p-3 text-xs text-violet-900">
              <strong>Mong muốn của chủ máy:</strong> {exchangePreference}
            </div>
          )}

          {loadingOwn ? (
            <p className="text-xs text-[#6b5e55]">
              Đang tải danh sách thiết bị đang mở bán của bạn...
            </p>
          ) : ownListings.length === 0 ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <p className="font-bold">
                Bạn chưa có thiết bị nào đang mở bán để mang ra trao đổi.
              </p>
              <p className="mt-1">
                Hãy đăng tin thiết bị bạn muốn đổi và chờ duyệt để sử dụng tính năng giao lưu đổi máy.
              </p>
              <Link
                href="/listings/create"
                className="mt-3 inline-flex rounded-xl bg-[#7c4a2d] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#633922]"
              >
                + Đăng tin thiết bị ngay
              </Link>
            </div>
          ) : (
            <>
              <Select
                label="Chọn thiết bị bạn mang ra trao đổi"
                value={offeredListingId}
                onChange={(e) => setOfferedListingId(e.target.value)}
                options={ownListings.map((item) => ({
                  value: item.id,
                  label: `${item.title} (${formatPriceVnd(item.price)})`,
                }))}
              />

              <Input
                label="Tiền bù thêm dự kiến (VNĐ)"
                type="number"
                min={0}
                step={100000}
                value={cashTopUpInput}
                onChange={(e) => setCashTopUpInput(e.target.value)}
                helperText="Nhập 0 nếu đề nghị trao đổi ngang."
              />

              <Textarea
                label="Ghi chú trao đổi"
                rows={3}
                value={exchangeMessage}
                onChange={(e) => setExchangeMessage(e.target.value)}
                placeholder="Mô tả thêm tình trạng máy của bạn và địa điểm gặp kiểm máy..."
              />
            </>
          )}

          {modalError && (
            <p role="alert" className="text-xs font-semibold text-rose-600">
              {modalError}
            </p>
          )}
        </div>
      </Modal>

      {/* Modal Báo cáo tin vi phạm */}
      <Modal
        open={activeSlot === "report"}
        onClose={() => setActiveSlot(null)}
        title="Báo cáo tin đăng vi phạm"
        description="Thông tin báo cáo sẽ được gửi tới đội ngũ kiểm duyệt để bảo vệ cộng đồng."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setActiveSlot(null)}>
              Hủy
            </Button>
            <Button
              variant="danger"
              disabled={pending}
              onClick={() => void submitReport()}
            >
              {pending ? "Đang gửi..." : "Gửi báo cáo"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Lý do báo cáo"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            options={REPORT_REASON_OPTIONS}
          />
          <Textarea
            label="Mô tả chi tiết (không bắt buộc)"
            rows={3}
            value={reportDescription}
            onChange={(e) => setReportDescription(e.target.value)}
            placeholder="Cung cấp thêm thông tin để kiểm duyệt viên xử lý nhanh hơn..."
          />
          {modalError && (
            <p role="alert" className="text-xs font-semibold text-rose-600">
              {modalError}
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
