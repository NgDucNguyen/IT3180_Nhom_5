"use client";

import Link from "next/link";
import {
  Button,
  Card,
  PriceText,
  StatusBadge,
  resolveListingImages,
} from "@/components/ui";
import { CheckIcon } from "@/components/ui/Icons";
import { PURCHASE_REQUEST_STATUS } from "@/lib/constants";
import type { PurchaseRequestDTO } from "@/features/purchase/service";

export interface IncomingRequestCardProps {
  request: PurchaseRequestDTO;
  isBusy: boolean;
  onAccept: (req: PurchaseRequestDTO) => void;
  onReject: (req: PurchaseRequestDTO) => void;
}

export function IncomingRequestCard({
  request,
  isBusy,
  onAccept,
  onReject,
}: IncomingRequestCardProps) {
  const images = resolveListingImages(undefined, request.listing.imagesJson);
  const isPending = request.status === PURCHASE_REQUEST_STATUS.PENDING;

  return (
    <Card className="rounded-2xl border-[#e7dfd8] p-4 shadow-2xs dark:border-[#362b25] dark:bg-[#1e1815]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Link
          href={`/listings/${request.listingId}`}
          className="h-20 w-full shrink-0 overflow-hidden rounded-xl bg-[#f6f4f2] sm:w-28 dark:bg-[#27201c]"
        >
          <img
            src={images[0]}
            alt={request.listing.title}
            className="h-full w-full object-cover"
          />
        </Link>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={request.status} entity="purchaseRequest" />
            <span className="text-xs text-[#6b5e55] dark:text-[#b8a89c]">
              Người mua:{" "}
              <Link
                href={`/users/${request.buyer.id}`}
                className="font-bold text-[#3e2723] hover:text-[#7c4a2d] dark:text-[#f5efe9] dark:hover:text-[#e3a77c]"
              >
                {request.buyer.fullName}
              </Link>
              {request.buyer.phone ? ` · ${request.buyer.phone}` : ""}
            </span>
          </div>
          <h3 className="line-clamp-1 text-sm font-bold text-[#222222] dark:text-[#f5efe9]">
            <Link
              href={`/listings/${request.listingId}`}
              className="hover:text-[#7c4a2d] dark:hover:text-[#e3a77c]"
            >
              {request.listing.title}
            </Link>
          </h3>
          <p className="text-xs text-[#57493f] dark:text-[#cbbdb2]">
            Giá đề nghị:{" "}
            <PriceText amount={request.offeredPrice} size="sm" /> · Niêm yết:{" "}
            <PriceText amount={request.listing.price} size="sm" />
          </p>
          {request.message && (
            <p className="rounded-lg bg-[#faf7f4] px-2.5 py-1 text-xs text-[#57493f] dark:bg-[#27201c] dark:text-[#d8cbc0]">
              Lời nhắn: &ldquo;{request.message}&rdquo;
            </p>
          )}
        </div>

        {isPending && (
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              variant="primary"
              size="sm"
              disabled={isBusy}
              onClick={() => onAccept(request)}
            >
              <span className="inline-flex items-center gap-1">
                <CheckIcon className="h-3.5 w-3.5 shrink-0" />
                Chấp nhận &amp; Khóa máy
              </span>
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={isBusy}
              onClick={() => onReject(request)}
            >
              Từ chối
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
