export { CatalogError } from "./errors";

export {
  getBrandBySlug,
  getCatalogBrands,
  getCatalogCategories,
  getCategoryBySlug,
  type CatalogBrandDetail,
  type CatalogBrandItem,
  type CatalogCategoryDetail,
  type CatalogCategoryItem,
} from "./queries";

export {
  createCatalogBrand,
  createCatalogCategory,
  deleteCatalogBrand,
  deleteCatalogCategory,
  findOrCreateCatalogBrand,
  findOrCreateCatalogCategory,
  mergeCatalogBrand,
  mergeCatalogCategory,
  updateCatalogBrand,
  updateCatalogCategory,
} from "./service";

export {
  slugifyCatalogName,
  validateCatalogName,
  validateCatalogSlug,
  validateCreateBrand,
  validateCreateCategory,
  validateMergeCatalogInput,
  validateUpdateBrand,
  validateUpdateCategory,
  type CreateBrandInput,
  type CreateCategoryInput,
  type UpdateBrandInput,
  type UpdateCategoryInput,
  type ValidationResult,
} from "./validation";
