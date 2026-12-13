import type { Condition, ListingStatus } from "@/lib/constants";

export type SortOption = "newest" | "price_asc" | "price_desc";
export type ViewMode = "grid" | "list";

export interface DiscoveryFilterParams {
  q?: string;
  category?: string;
  brand?: string;
  city?: string;
  condition?: Condition;
  minPrice?: number;
  maxPrice?: number;
  allowExchange?: boolean;
  sort: SortOption;
  view?: ViewMode;
  page: number;
  limit: number;
}

export interface CatalogCategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  activeCount: number;
}

export interface CatalogBrandItem {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  activeCount: number;
}

export interface DiscoveryCatalogSummary {
  categories: CatalogCategoryItem[];
  brands: CatalogBrandItem[];
  totalActiveListings: number;
  totalExchangeListings: number;
}

export interface ListingSellerShopBadge {
  id: string;
  name: string;
  slug: string;
  avatarUrl: string | null;
  city: string;
  bannerTheme: string;
  isVerified: boolean;
}

export interface DiscoveryListingItem {
  id: string;
  title: string;
  description: string;
  price: number;
  condition: Condition;
  specs: Record<string, string>;
  specsJson?: string | null;
  images: string[];
  allowExchange: boolean;
  exchangePreference: string | null;
  status: ListingStatus;
  createdAt: Date;
  category: {
    id: string;
    name: string;
    slug: string;
    icon: string | null;
  };
  brand: {
    id: string;
    name: string;
    slug: string;
  } | null;
  seller: {
    id: string;
    fullName: string;
    city: string;
    avatarUrl: string | null;
    averageRating?: number;
    reviewCount?: number;
    shop?: ListingSellerShopBadge | null;
  };
}

export interface DiscoverySearchResult {
  items: DiscoveryListingItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  appliedFilters: DiscoveryFilterParams;
}

export interface MarketPriceRange {
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
  sampleCount: number;
  isGoodDeal: boolean;
}

export interface DiscoveryListingDetail extends DiscoveryListingItem {
  updatedAt: Date;
  seller: {
    id: string;
    fullName: string;
    phone: string | null;
    city: string;
    avatarUrl: string | null;
    createdAt: Date;
    averageRating: number;
    reviewCount: number;
    shop?: (ListingSellerShopBadge & { tagline: string | null }) | null;
    activeListingCount?: number;
    soldListingCount?: number;
  };
  marketPriceRange?: MarketPriceRange | null;
  isAvailableForDeal: boolean;
  pendingPurchaseRequestCount: number;
  pendingExchangeOfferCount: number;
}
