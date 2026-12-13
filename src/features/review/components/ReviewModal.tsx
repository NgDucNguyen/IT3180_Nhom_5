"use client";

import { useState } from "react";
import { Button, Modal, Textarea } from "@/components/ui";
import { CheckIcon, StarIcon } from "@/components/ui/Icons";
import { REVIEW_TAGS } from "@/lib/constants";

export interface ReviewModalProps {
  open: boolean;
  onClose: () => void;
  transactionId: string;
  partnerName: string;
  listingTitle: string;
  onSuccess: () => void;
}

const RATING_LABELS: Record<number, string> = {
  1: "Rất không hài lòng",
  2: "Không hài lòng",
  3: "Bình thường",
  4: "Hài lòng",
  5: "Tuyệt vời",
};

/**
 * Hộp thoại gửi Đánh giá sao (1–5 sao) + Thẻ nhận xét nhanh + Bình luận
 * sau khi giao dịch đạt trạng thái COMPLETED.
 */
export function ReviewModal({
  open,
  onClose,
  transactionId,
  partnerName,
  listingTitle,
  onSuccess,
}: ReviewModalProps) {
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([
    "Đúng mô tả",
    "Giao tiếp thân thiện",
  ]);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  }

  async function handleSubmit() {
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionId,
          rating,
          tags: selectedTags,
          comment: comment.trim() || null,
        }),
      });
      const body = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(body.error?.message ?? "Không thể gửi đánh giá lúc này.");
        return;
      }
      setComment("");
      onSuccess();
      onClose();
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Đánh giá ${partnerName}`}
      description={`Giao dịch: ${listingTitle}`}
      size="md"
      footer={
        <>
          <Button variant="outline" disabled={submitting} onClick={onClose}>
            Để sau
          </Button>
          <Button
            variant="primary"
            disabled={submitting}
            onClick={() => void handleSubmit()}
          >
            {submitting ? "Đang gửi..." : "Gửi đánh giá"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Chọn số sao 1..5 */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`${star} sao`}
                className={`inline-flex items-center justify-center p-1 transition-all duration-300 ease-out hover:scale-125 active:scale-95 ${
                  star <= rating ? "text-amber-500 scale-110" : "text-[#dfd5cc]"
                }`}
              >
                <StarIcon filled={star <= rating} className="h-7 w-7" />
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs font-bold text-[#7c4a2d]">
            {rating}/5 - {RATING_LABELS[rating]}
          </p>
        </div>

        {/* Thẻ nhận xét nhanh */}
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#6b5e55]">
            Điểm bạn ấn tượng
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {REVIEW_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-[#7c4a2d] bg-[#f5ece4] text-[#7c4a2d]"
                      : "border-[#dfd5cc] bg-white text-[#57493f] hover:border-[#7c4a2d]"
                  }`}
                >
                  {active ? (
                    <CheckIcon className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <span aria-hidden="true">+</span>
                  )}
                  <span>{tag}</span>
                </button>
              );
            })}
          </div>
        </div>

        <Textarea
          label="Nhận xét chi tiết (không bắt buộc)"
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Chia sẻ trải nghiệm kiểm máy, thái độ giao tiếp hoặc tốc độ giao dịch..."
        />

        {error && (
          <p role="alert" className="text-xs font-semibold text-rose-600">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
