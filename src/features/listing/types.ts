import type { AutoModerationResult } from "@/lib/auto-moderation";
import type { Condition, ListingStatus } from "@/lib/constants";

export interface ListingInput {
  title: string;
  description: string;
  price: number;
  condition: Condition;
  categoryId: string;
  brandId: string | null;
  customCategoryName?: string;
  customBrandName?: string;
  specsJson: string | null;
  imagesJson: string | null;
  allowExchange: boolean;
  exchangePreference: string | null;
}

export interface SellerListing extends ListingInput {
  id: string;
  sellerId: string;
  status: ListingStatus;
  createdAt: string;
  updatedAt: string;
  category: { id: string; name: string };
  brand: { id: string; name: string } | null;
  moderation?: AutoModerationResult;
  imageCleanupPending?: boolean;
}

export interface DeleteListingResult {
  id: string;
  imageCleanupPending?: boolean;
}

export interface SellerListingsResult {
  items: SellerListing[];
  page: number;
  limit: number;
  total: number;
}

export interface ListingCatalogOption {
  id: string;
  name: string;
}
