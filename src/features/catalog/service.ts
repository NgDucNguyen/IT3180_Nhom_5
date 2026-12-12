import { recordAdminAudit } from "@/lib/audit-log";
import {
  AUDIT_ACTION,
  AUDIT_TARGET_TYPE,
  type AuditAction,
  type AuditTargetType,
} from "@/lib/constants";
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

async function writeCatalogWithAudit<T>(
  operation: (tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0]) => Promise<{
    result: T;
    targetId: string;
    metadata: Record<string, unknown>;
  }>,
  audit: {
    adminId?: string;
    action: AuditAction;
    targetType: AuditTargetType;
  },
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    const { result, targetId, metadata } = await operation(tx);
    if (audit.adminId) {
      // Ghi nhật ký quản trị cùng transaction để đảm bảo toàn vẹn dữ liệu.
      await recordAdminAudit(
        {
          adminId: audit.adminId,
          action: audit.action,
          targetType: audit.targetType,
          targetId,
          metadata,
        },
        tx,
      );
    }
    return result;
  });
}

/** Tạo mới danh mục thiết bị (chỉ Admin). */
export async function createCatalogCategory(
  input: CreateCategoryInput,
  adminId?: string,
): Promise<CatalogCategoryItem> {
  return writeCatalogWithAudit(
    async (tx) => {
      const created = await tx.category.create({
        data: {
          name: input.name,
          slug: input.slug,
          description: input.description,
          icon: input.icon,
        },
        select: CATEGORY_SELECT,
      });
      const { _count, ...rest } = created;
      return {
        result: { ...rest, listingCount: _count.listings },
        targetId: created.id,
        metadata: { name: created.name, slug: created.slug },
      };
    },
    {
      adminId,
      action: AUDIT_ACTION.CREATE_CATEGORY,
      targetType: AUDIT_TARGET_TYPE.CATEGORY,
    },
  );
}

/** Cập nhật danh mục thiết bị theo ID (chỉ Admin). */
export async function updateCatalogCategory(
  id: string,
  input: UpdateCategoryInput,
  adminId?: string,
): Promise<CatalogCategoryItem> {
  return writeCatalogWithAudit(
    async (tx) => {
      const updated = await tx.category.update({
        where: { id },
        data: input,
        select: CATEGORY_SELECT,
      });
      const { _count, ...rest } = updated;
      return {
        result: { ...rest, listingCount: _count.listings },
        targetId: updated.id,
        metadata: { changedFields: Object.keys(input), slug: updated.slug },
      };
    },
    {
      adminId,
      action: AUDIT_ACTION.UPDATE_CATEGORY,
      targetType: AUDIT_TARGET_TYPE.CATEGORY,
    },
  );
}

/** Tạo mới thương hiệu (chỉ Admin). */
export async function createCatalogBrand(
  input: CreateBrandInput,
  adminId?: string,
): Promise<CatalogBrandItem> {
  return writeCatalogWithAudit(
    async (tx) => {
      const created = await tx.brand.create({
        data: {
          name: input.name,
          slug: input.slug,
          logoUrl: input.logoUrl,
        },
        select: BRAND_SELECT,
      });
      const { _count, ...rest } = created;
      return {
        result: { ...rest, listingCount: _count.listings },
        targetId: created.id,
        metadata: { name: created.name, slug: created.slug },
      };
    },
    {
      adminId,
      action: AUDIT_ACTION.CREATE_BRAND,
      targetType: AUDIT_TARGET_TYPE.BRAND,
    },
  );
}

/** Cập nhật thương hiệu theo ID (chỉ Admin). */
export async function updateCatalogBrand(
  id: string,
  input: UpdateBrandInput,
  adminId?: string,
): Promise<CatalogBrandItem> {
  return writeCatalogWithAudit(
    async (tx) => {
      const updated = await tx.brand.update({
        where: { id },
        data: input,
        select: BRAND_SELECT,
      });
      const { _count, ...rest } = updated;
      return {
        result: { ...rest, listingCount: _count.listings },
        targetId: updated.id,
        metadata: { changedFields: Object.keys(input), slug: updated.slug },
      };
    },
    {
      adminId,
      action: AUDIT_ACTION.UPDATE_BRAND,
      targetType: AUDIT_TARGET_TYPE.BRAND,
    },
  );
}
