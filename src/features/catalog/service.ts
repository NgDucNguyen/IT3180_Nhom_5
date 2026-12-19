import { Prisma } from "@prisma/client";
import { recordAdminAudit } from "@/lib/audit-log";
import {
  AUDIT_ACTION,
  AUDIT_TARGET_TYPE,
  type AuditAction,
  type AuditTargetType,
} from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { CatalogError } from "./errors";
import type { CatalogBrandItem, CatalogCategoryItem } from "./queries";
import {
  slugifyCatalogName,
  validateCatalogName,
  validateCatalogSlug,
  type CreateBrandInput,
  type CreateCategoryInput,
  type UpdateBrandInput,
  type UpdateCategoryInput,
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

/** Chuẩn hóa tên hiển thị để so khớp trùng không phân biệt hoa/thường. */
function normalizeDisplayName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

async function assertUniqueCategoryName(
  tx: Prisma.TransactionClient,
  name: string,
  excludeId?: string,
): Promise<void> {
  const normalized = normalizeDisplayName(name);
  const existing = await tx.category.findMany({
    where: excludeId ? { id: { not: excludeId } } : undefined,
    select: { name: true },
  });
  if (existing.some((item) => normalizeDisplayName(item.name) === normalized)) {
    throw new CatalogError(
      "CONFLICT",
      `Tên danh mục "${name}" đã tồn tại trên hệ thống.`,
      409,
    );
  }
}

async function assertUniqueBrandName(
  tx: Prisma.TransactionClient,
  name: string,
  excludeId?: string,
): Promise<void> {
  const normalized = normalizeDisplayName(name);
  const existing = await tx.brand.findMany({
    where: excludeId ? { id: { not: excludeId } } : undefined,
    select: { name: true },
  });
  if (existing.some((item) => normalizeDisplayName(item.name) === normalized)) {
    throw new CatalogError(
      "CONFLICT",
      `Tên thương hiệu "${name}" đã tồn tại trên hệ thống.`,
      409,
    );
  }
}

/** Tạo mới danh mục thiết bị (chỉ Admin). */
export async function createCatalogCategory(
  input: CreateCategoryInput,
  adminId?: string,
): Promise<CatalogCategoryItem> {
  return writeCatalogWithAudit(
    async (tx) => {
      await assertUniqueCategoryName(tx, input.name);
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
      if (input.name !== undefined) {
        await assertUniqueCategoryName(tx, input.name, id);
      }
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
      await assertUniqueBrandName(tx, input.name);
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
      if (input.name !== undefined) {
        await assertUniqueBrandName(tx, input.name, id);
      }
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

/** Xóa danh mục chưa có tin đăng nào (chỉ Admin). */
export async function deleteCatalogCategory(
  id: string,
  adminId?: string,
): Promise<{ id: string; deleted: true }> {
  return writeCatalogWithAudit(
    async (tx) => {
      const existing = await tx.category.findUnique({
        where: { id },
        select: CATEGORY_SELECT,
      });
      if (!existing) {
        throw new CatalogError("NOT_FOUND", "Không tìm thấy danh mục.", 404);
      }
      if (existing._count.listings > 0) {
        throw new CatalogError(
          "CONFLICT",
          `Danh mục "${existing.name}" đang có ${existing._count.listings} tin đăng, không thể xóa trực tiếp. Hãy gộp sang danh mục chuẩn trước.`,
          409,
        );
      }
      try {
        await tx.category.delete({ where: { id } });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
          throw new CatalogError(
            "CONFLICT",
            `Danh mục "${existing.name}" vừa phát sinh tin đăng liên quan, không thể xóa trực tiếp.`,
            409,
          );
        }
        throw error;
      }
      return {
        result: { id, deleted: true as const },
        targetId: id,
        metadata: { name: existing.name, slug: existing.slug },
      };
    },
    {
      adminId,
      action: AUDIT_ACTION.DELETE_CATEGORY,
      targetType: AUDIT_TARGET_TYPE.CATEGORY,
    },
  );
}

/** Gộp danh mục nguồn (thường do người dùng tự nhập) sang danh mục chuẩn đích (chỉ Admin). */
export async function mergeCatalogCategory(
  sourceId: string,
  targetId: string,
  adminId?: string,
): Promise<CatalogCategoryItem> {
  if (sourceId === targetId) {
    throw new CatalogError(
      "VALIDATION_ERROR",
      "Danh mục nguồn và danh mục đích không được trùng nhau.",
      400,
    );
  }

  return writeCatalogWithAudit(
    async (tx) => {
      const [source, target] = await Promise.all([
        tx.category.findUnique({ where: { id: sourceId }, select: CATEGORY_SELECT }),
        tx.category.findUnique({ where: { id: targetId }, select: CATEGORY_SELECT }),
      ]);
      if (!source) {
        throw new CatalogError("NOT_FOUND", "Không tìm thấy danh mục nguồn.", 404);
      }
      if (!target) {
        throw new CatalogError("NOT_FOUND", "Không tìm thấy danh mục đích.", 404);
      }

      const moved = await tx.listing.updateMany({
        where: { categoryId: sourceId },
        data: { categoryId: targetId },
      });

      await tx.category.delete({ where: { id: sourceId } });

      const updatedTarget = await tx.category.findUniqueOrThrow({
        where: { id: targetId },
        select: CATEGORY_SELECT,
      });
      const { _count, ...rest } = updatedTarget;

      return {
        result: { ...rest, listingCount: _count.listings },
        targetId,
        metadata: {
          sourceId: source.id,
          sourceName: source.name,
          sourceSlug: source.slug,
          movedListingsCount: moved.count,
        },
      };
    },
    {
      adminId,
      action: AUDIT_ACTION.MERGE_CATEGORY,
      targetType: AUDIT_TARGET_TYPE.CATEGORY,
    },
  );
}

/** Xóa thương hiệu chưa có tin đăng nào (chỉ Admin). */
export async function deleteCatalogBrand(
  id: string,
  adminId?: string,
): Promise<{ id: string; deleted: true }> {
  return writeCatalogWithAudit(
    async (tx) => {
      const existing = await tx.brand.findUnique({
        where: { id },
        select: BRAND_SELECT,
      });
      if (!existing) {
        throw new CatalogError("NOT_FOUND", "Không tìm thấy thương hiệu.", 404);
      }
      if (existing._count.listings > 0) {
        throw new CatalogError(
          "CONFLICT",
          `Thương hiệu "${existing.name}" đang có ${existing._count.listings} tin đăng, không thể xóa trực tiếp. Hãy gộp sang thương hiệu chuẩn trước.`,
          409,
        );
      }
      try {
        await tx.brand.delete({ where: { id } });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
          throw new CatalogError(
            "CONFLICT",
            `Thương hiệu "${existing.name}" vừa phát sinh tin đăng liên quan, không thể xóa trực tiếp.`,
            409,
          );
        }
        throw error;
      }
      return {
        result: { id, deleted: true as const },
        targetId: id,
        metadata: { name: existing.name, slug: existing.slug },
      };
    },
    {
      adminId,
      action: AUDIT_ACTION.DELETE_BRAND,
      targetType: AUDIT_TARGET_TYPE.BRAND,
    },
  );
}

/** Gộp thương hiệu nguồn sang thương hiệu chuẩn đích (chỉ Admin). */
export async function mergeCatalogBrand(
  sourceId: string,
  targetId: string,
  adminId?: string,
): Promise<CatalogBrandItem> {
  if (sourceId === targetId) {
    throw new CatalogError(
      "VALIDATION_ERROR",
      "Thương hiệu nguồn và thương hiệu đích không được trùng nhau.",
      400,
    );
  }

  return writeCatalogWithAudit(
    async (tx) => {
      const [source, target] = await Promise.all([
        tx.brand.findUnique({ where: { id: sourceId }, select: BRAND_SELECT }),
        tx.brand.findUnique({ where: { id: targetId }, select: BRAND_SELECT }),
      ]);
      if (!source) {
        throw new CatalogError("NOT_FOUND", "Không tìm thấy thương hiệu nguồn.", 404);
      }
      if (!target) {
        throw new CatalogError("NOT_FOUND", "Không tìm thấy thương hiệu đích.", 404);
      }

      const moved = await tx.listing.updateMany({
        where: { brandId: sourceId },
        data: { brandId: targetId },
      });

      await tx.brand.delete({ where: { id: sourceId } });

      const updatedTarget = await tx.brand.findUniqueOrThrow({
        where: { id: targetId },
        select: BRAND_SELECT,
      });
      const { _count, ...rest } = updatedTarget;

      return {
        result: { ...rest, listingCount: _count.listings },
        targetId,
        metadata: {
          sourceId: source.id,
          sourceName: source.name,
          sourceSlug: source.slug,
          movedListingsCount: moved.count,
        },
      };
    },
    {
      adminId,
      action: AUDIT_ACTION.MERGE_BRAND,
      targetType: AUDIT_TARGET_TYPE.BRAND,
    },
  );
}

/**
 * Helper dùng chung (chuẩn hóa cho TV3 gọi khi thành viên tự nhập tên danh mục mới).
 * Kiểm tra tên, chuẩn hóa slug tiếng Việt, tránh tạo trùng và không gán emoji thô.
 */
export async function findOrCreateCatalogCategory(
  tx: Prisma.TransactionClient,
  rawName: string,
): Promise<{ id: string; name: string; slug: string }> {
  const nameValidation = validateCatalogName(rawName);
  if (!nameValidation.valid) {
    throw new CatalogError("VALIDATION_ERROR", nameValidation.message, 400);
  }
  const slug = slugifyCatalogName(nameValidation.data);
  const slugValidation = validateCatalogSlug(slug);
  if (!slugValidation.valid) {
    throw new CatalogError("VALIDATION_ERROR", slugValidation.message, 400);
  }

  try {
    return await tx.category.upsert({
      where: { slug: slugValidation.data },
      update: {},
      create: {
        name: nameValidation.data,
        slug: slugValidation.data,
        icon: null,
      },
      select: { id: true, name: true, slug: true },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return tx.category.findUniqueOrThrow({
        where: { slug: slugValidation.data },
        select: { id: true, name: true, slug: true },
      });
    }
    throw error;
  }
}

/**
 * Helper dùng chung (chuẩn hóa cho TV3 gọi khi thành viên tự nhập thương hiệu mới).
 * Kiểm tra tên, chuẩn hóa slug tiếng Việt và tránh tạo trùng không dấu/có dấu.
 */
export async function findOrCreateCatalogBrand(
  tx: Prisma.TransactionClient,
  rawName: string,
): Promise<{ id: string; name: string; slug: string }> {
  const nameValidation = validateCatalogName(rawName);
  if (!nameValidation.valid) {
    throw new CatalogError("VALIDATION_ERROR", nameValidation.message, 400);
  }
  const slug = slugifyCatalogName(nameValidation.data);
  const slugValidation = validateCatalogSlug(slug);
  if (!slugValidation.valid) {
    throw new CatalogError("VALIDATION_ERROR", slugValidation.message, 400);
  }

  try {
    return await tx.brand.upsert({
      where: { slug: slugValidation.data },
      update: {},
      create: {
        name: nameValidation.data,
        slug: slugValidation.data,
        logoUrl: null,
      },
      select: { id: true, name: true, slug: true },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return tx.brand.findUniqueOrThrow({
        where: { slug: slugValidation.data },
        select: { id: true, name: true, slug: true },
      });
    }
    throw error;
  }
}
