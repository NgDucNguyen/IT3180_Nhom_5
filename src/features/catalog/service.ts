import { prisma } from "@/lib/prisma";
import type { CatalogBrandItem, CatalogCategoryItem } from "./queries";
import type {
  CreateBrandInput,
  CreateCategoryInput,
  UpdateBrandInput,
  UpdateCategoryInput,
} from "./validation";

const CATEGORY_SELECT = {
  id: true,
  name: true,
  slug: true,
  description: true,
  icon: true,
  _count: { select: { listings: true } },
} as const;

const BRAND_SELECT = {
  id: true,
  name: true,
  slug: true,
  logoUrl: true,
  _count: { select: { listings: true } },
} as const;

/** Tạo mới danh mục thiết bị (chỉ Admin). */
export async function createCatalogCategory(
  input: CreateCategoryInput,
): Promise<CatalogCategoryItem> {
  const created = await prisma.category.create({
    data: {
      name: input.name,
      slug: input.slug,
      description: input.description,
      icon: input.icon,
    },
    select: CATEGORY_SELECT,
  });

  const { _count, ...rest } = created;
  return { ...rest, listingCount: _count.listings };
}

/** Cập nhật danh mục thiết bị theo ID (chỉ Admin). */
export async function updateCatalogCategory(
  id: string,
  input: UpdateCategoryInput,
): Promise<CatalogCategoryItem> {
  const updated = await prisma.category.update({
    where: { id },
    data: input,
    select: CATEGORY_SELECT,
  });

  const { _count, ...rest } = updated;
  return { ...rest, listingCount: _count.listings };
}

/** Tạo mới thương hiệu (chỉ Admin). */
export async function createCatalogBrand(
  input: CreateBrandInput,
): Promise<CatalogBrandItem> {
  const created = await prisma.brand.create({
    data: {
      name: input.name,
      slug: input.slug,
      logoUrl: input.logoUrl,
    },
    select: BRAND_SELECT,
  });

  const { _count, ...rest } = created;
  return { ...rest, listingCount: _count.listings };
}

/** Cập nhật thương hiệu theo ID (chỉ Admin). */
export async function updateCatalogBrand(
  id: string,
  input: UpdateBrandInput,
): Promise<CatalogBrandItem> {
  const updated = await prisma.brand.update({
    where: { id },
    data: input,
    select: BRAND_SELECT,
  });

  const { _count, ...rest } = updated;
  return { ...rest, listingCount: _count.listings };
}
