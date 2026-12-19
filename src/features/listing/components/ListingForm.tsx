"use client";

import Link from "next/link";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Input, Select, Textarea } from "@/components/ui";
import { CONDITION, CONDITION_LABEL_VI, CONDITION_VALUES, LISTING_STATUS, LISTING_UPLOAD_CONFIG, isCondition, type Condition } from "@/lib/constants";
import { parseSpecsJson } from "@/features/discovery/utils";
import { listingApi } from "../api";
import type { ListingCatalogOption, SellerListing } from "../types";

interface ListingFormProps {
  listing?: SellerListing;
  initialCategories?: ListingCatalogOption[];
  initialBrands?: ListingCatalogOption[];
  onSaved?: (listing: SellerListing) => void;
  onCancel?: () => void;
  onBusyChange?: (busy: boolean) => void;
}

const SPEC_FIELDS = [
  ["screen", "Màn hình", "6.1 inch / 15.6 inch"],
  ["cpu", "CPU / Vi xử lý", "Apple A15 / Intel Core i5"],
  ["ram", "RAM", "8 GB"],
  ["storage", "Bộ nhớ / Lưu trữ", "256 GB / SSD 512 GB"],
  ["battery", "Pin", "Còn 90% / 5 giờ sử dụng"],
] as const;

const { ALLOWED_IMAGE_MIMES, MAX_FILES, MAX_FILE_SIZE_BYTES } = LISTING_UPLOAD_CONFIG;
const CUSTOM_OPTION_VALUE = "__custom__";

function readFormJson(value: string | null | undefined): unknown {
  try {
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export function ListingForm({
  listing,
  initialCategories,
  initialBrands,
  onSaved,
  onCancel,
  onBusyChange,
}: ListingFormProps) {
  const router = useRouter();
  const hasServerCatalog =
    Boolean(initialCategories && initialCategories.length > 0 && initialBrands);
  const [categories, setCategories] = useState<ListingCatalogOption[]>(
    initialCategories ?? [],
  );
  const [brands, setBrands] = useState<ListingCatalogOption[]>(
    initialBrands ?? [],
  );
  const [catalogLoading, setCatalogLoading] = useState(!hasServerCatalog);
  const [catalogError, setCatalogError] = useState("");
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const initialSpecs = parseSpecsJson(listing?.specsJson);
  const initialCustomCondition = initialSpecs.conditionDetail ?? "";
  const [allowExchange, setAllowExchange] = useState(listing?.allowExchange ?? false);
  const [categoryId, setCategoryId] = useState(listing?.categoryId ?? "");
  const [brandId, setBrandId] = useState(listing?.brandId ?? "");
  const [customCategoryName, setCustomCategoryName] = useState("");
  const [customBrandName, setCustomBrandName] = useState("");
  const [conditionValue, setConditionValue] = useState<string>(
    initialCustomCondition ? CUSTOM_OPTION_VALUE : (listing?.condition ?? CONDITION.GOOD),
  );
  const [customConditionText, setCustomConditionText] = useState(initialCustomCondition);
  const [customConditionGroup, setCustomConditionGroup] = useState<Condition>(listing?.condition ?? CONDITION.FAIR);
  const [pending, setPending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const parsedImages = readFormJson(listing?.imagesJson);
  const initialImages = Array.isArray(parsedImages)
    ? parsedImages.filter((value: unknown): value is string => typeof value === "string" && Boolean(value.trim()))
    : [];
  const [images, setImages] = useState(initialImages);
  const busy = pending || uploading;

  useEffect(() => {
    if (hasServerCatalog && catalogAttempt === 0) return;
    const controller = new AbortController();
    setCatalogLoading(true);
    setCatalogError("");
    Promise.all([
      listingApi<ListingCatalogOption[]>("/api/categories", { signal: controller.signal }),
      listingApi<ListingCatalogOption[]>("/api/brands", { signal: controller.signal }),
    ]).then(([categoryItems, brandItems]) => {
      if (controller.signal.aborted) return;
      setCategories(categoryItems);
      setBrands(brandItems);
    }).catch(() => {
      if (!controller.signal.aborted) setCatalogError("Chưa tải được danh mục và thương hiệu. Vui lòng thử lại.");
    }).finally(() => {
      if (!controller.signal.aborted) setCatalogLoading(false);
    });
    return () => controller.abort();
  }, [catalogAttempt, hasServerCatalog]);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (busy || !files.length) return;
    setUploadError("");
    if (images.length + files.length > MAX_FILES) {
      setUploadError(`Mỗi tin đăng có tối đa ${MAX_FILES} ảnh. Hãy chọn ít ảnh hơn hoặc gỡ ảnh đã có.`);
      return;
    }
    if (files.some((file) => file.size === 0 || file.size > MAX_FILE_SIZE_BYTES)) {
      setUploadError(`Mỗi ảnh phải có dung lượng lớn hơn 0 và tối đa ${MAX_FILE_SIZE_BYTES / 1024 ** 2} MB.`);
      return;
    }
    const form = new FormData();
    for (const file of files) form.append("files", file);
    setUploading(true);
    onBusyChange?.(true);
    try {
      const { urls } = await listingApi<{ urls: string[] }>("/api/listings/upload", { method: "POST", body: form });
      setImages((current) => [...current, ...urls]);
    } catch (failure) {
      setUploadError(failure instanceof Error ? failure.message : "Không thể tải ảnh. Vui lòng thử lại.");
    } finally {
      setUploading(false);
      onBusyChange?.(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    // Giữ thông số ngoài năm ô chuẩn khi sửa tin do module khác hoặc seed tạo.
    const originalSpecs = readFormJson(listing?.specsJson);
    const specs: Record<string, unknown> = originalSpecs && typeof originalSpecs === "object" && !Array.isArray(originalSpecs)
      ? { ...originalSpecs } : {};
    for (const [key] of SPEC_FIELDS) {
      const value = text(`spec-${key}`);
      if (!value) delete specs[key];
      else if (value !== initialSpecs[key]) specs[key] = value;
    }
    const isCustomCategory = categoryId === CUSTOM_OPTION_VALUE;
    const isCustomBrand = brandId === CUSTOM_OPTION_VALUE;
    const isCustomCondition = conditionValue === CUSTOM_OPTION_VALUE;
    const trimmedCustomCategory = customCategoryName.trim();
    const trimmedCustomBrand = customBrandName.trim();
    const trimmedCustomCondition = customConditionText.trim();
    if (isCustomCategory && (trimmedCustomCategory.length < 2 || trimmedCustomCategory.length > 60)) {
      setError("Tên danh mục tự nhập cần từ 2 đến 60 ký tự.");
      return;
    }
    if (isCustomBrand && (trimmedCustomBrand.length < 2 || trimmedCustomBrand.length > 60)) {
      setError("Tên thương hiệu tự nhập cần từ 2 đến 60 ký tự.");
      return;
    }
    if (isCustomCondition && (trimmedCustomCondition.length < 2 || trimmedCustomCondition.length > 60)) {
      setError("Tình trạng tự nhập cần từ 2 đến 60 ký tự.");
      return;
    }

    if (isCustomCondition) {
      specs.conditionDetail = trimmedCustomCondition;
    } else {
      delete specs.conditionDetail;
    }

    const imagesChanged = images.length !== initialImages.length || images.some((url, index) => url !== initialImages[index]);
    const input = {
      title: text("title"), description: text("description"), price: Number(text("price")),
      ...(isCustomCategory
        ? { customCategoryName: trimmedCustomCategory }
        : { categoryId: text("categoryId") }),
      ...(isCustomBrand
        ? { customBrandName: trimmedCustomBrand, brandId: null }
        : { brandId: text("brandId") || null }),
      condition: isCustomCondition ? customConditionGroup : conditionValue,
      ...(listing ? { expectedUpdatedAt: listing.updatedAt } : {}),
      specsJson: Object.keys(specs).length || listing?.specsJson ? JSON.stringify(specs) : null,
      ...(!listing || imagesChanged ? { imagesJson: images.length ? JSON.stringify(images) : null } : {}),
      allowExchange, exchangePreference: allowExchange ? text("exchangePreference") || null : null,
    };
    setError("");
    setPending(true);
    onBusyChange?.(true);
    try {
      const saved = await listingApi<SellerListing>(listing ? `/api/listings/${listing.id}` : "/api/listings", {
        method: listing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (onSaved) onSaved(saved);
      else {
        router.push(
          saved.status === LISTING_STATUS.ACTIVE
            ? "/seller/listings?created=auto"
            : "/seller/listings?created=1",
        );
        router.refresh();
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setPending(false);
      onBusyChange?.(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" aria-busy={busy}>
      {listing?.status === LISTING_STATUS.ACTIVE && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Thay đổi nội dung tin đang bán sẽ gửi tin về chờ duyệt lại. Các yêu cầu mua và đề nghị trao đổi đang chờ sẽ được từ chối tự động.
        </p>
      )}
      {listing?.status === LISTING_STATUS.HIDDEN && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Thay đổi nội dung tin đã ẩn sẽ gửi tin về chờ duyệt lại. Các yêu cầu mua và đề nghị trao đổi còn chờ sẽ được từ chối tự động. Tin chỉ hiển thị công khai sau khi được duyệt.
        </p>
      )}
      {listing?.status === LISTING_STATUS.REJECTED && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Lưu thông tin để gửi tin bị từ chối về chờ duyệt lại.
        </p>
      )}
      {catalogLoading && <p role="status" className="text-sm text-slate-500">Đang tải danh mục và thương hiệu...</p>}
      {catalogError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
          <p>{catalogError}</p>
          <Button variant="outline" size="sm" onClick={() => setCatalogAttempt((value) => value + 1)}>Thử lại</Button>
        </div>
      )}
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      <fieldset disabled={busy} className="min-w-0 space-y-6">
        <Card className="space-y-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900">Thông tin thiết bị</h2>
          <Input name="title" label="Tiêu đề tin đăng" required minLength={5} maxLength={120}
            defaultValue={listing?.title} placeholder="Ví dụ: iPhone 13 128 GB, pin 90%" helperText="Từ 5 đến 120 ký tự." />
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2.5">
              <Select
                name="categoryId"
                label="Danh mục"
                required
                placeholder="Chọn danh mục"
                value={categoryId}
                onChange={(event) => {
                  setCategoryId(event.target.value);
                  if (event.target.value !== CUSTOM_OPTION_VALUE) {
                    setCustomCategoryName("");
                  }
                }}
                disabled={catalogLoading || Boolean(catalogError)}
                options={[
                  ...categories.map((item) => ({ value: item.id, label: item.name })),
                  { value: CUSTOM_OPTION_VALUE, label: "+ Khác (tự nhập danh mục mới)" },
                ]}
              />
              {categoryId === CUSTOM_OPTION_VALUE && (
                <Input
                  name="customCategoryName"
                  label="Nhập tên danh mục mới"
                  required
                  minLength={2}
                  maxLength={60}
                  value={customCategoryName}
                  onChange={(event) => setCustomCategoryName(event.target.value)}
                  placeholder="Ví dụ: Máy ảnh & Ống kính, Màn hình, Máy chơi game..."
                />
              )}
            </div>

            <div className="space-y-2.5">
              <Select
                name="brandId"
                label="Thương hiệu"
                value={brandId}
                onChange={(event) => {
                  setBrandId(event.target.value);
                  if (event.target.value !== CUSTOM_OPTION_VALUE) {
                    setCustomBrandName("");
                  }
                }}
                disabled={catalogLoading || Boolean(catalogError)}
                options={[
                  { value: "", label: "Không có / Không rõ thương hiệu" },
                  ...brands.map((item) => ({ value: item.id, label: item.name })),
                  { value: CUSTOM_OPTION_VALUE, label: "+ Khác (tự nhập thương hiệu mới)" },
                ]}
              />
              {brandId === CUSTOM_OPTION_VALUE && (
                <Input
                  name="customBrandName"
                  label="Nhập tên thương hiệu mới"
                  required
                  minLength={2}
                  maxLength={60}
                  value={customBrandName}
                  onChange={(event) => setCustomBrandName(event.target.value)}
                  placeholder="Ví dụ: Lenovo, MSI, Logitech, Canon..."
                />
              )}
            </div>

            <Input name="price" type="number" label="Giá bán (VNĐ)" required min={1} max={2_147_483_647}
              step={1} inputMode="numeric" defaultValue={listing?.price} placeholder="8500000" rightAddon="₫" />
            <div className="space-y-2.5">
              <Select
                name="condition"
                label="Tình trạng"
                required
                value={conditionValue}
                onChange={(event) => {
                  if (event.target.value === CUSTOM_OPTION_VALUE && isCondition(conditionValue)) setCustomConditionGroup(conditionValue);
                  setConditionValue(event.target.value);
                  if (event.target.value !== CUSTOM_OPTION_VALUE) {
                    setCustomConditionText("");
                  }
                }}
                options={[
                  ...CONDITION_VALUES.map((value) => ({
                    value,
                    label: CONDITION_LABEL_VI[value],
                  })),
                  { value: CUSTOM_OPTION_VALUE, label: "+ Khác (tự nhập tình trạng)" },
                ]}
              />
              {conditionValue === CUSTOM_OPTION_VALUE && (
                <div className="space-y-2.5">
                <Select name="customConditionGroup" label="Nhóm tình trạng để lọc" required value={customConditionGroup}
                  onChange={(event) => { if (isCondition(event.target.value)) setCustomConditionGroup(event.target.value); }}
                  options={CONDITION_VALUES.map((value) => ({ value, label: CONDITION_LABEL_VI[value] }))} />
                <Input
                  name="customConditionText"
                  label="Nhập tình trạng thiết bị"
                  required
                  minLength={2}
                  maxLength={60}
                  value={customConditionText}
                  onChange={(event) => setCustomConditionText(event.target.value)}
                  placeholder="Ví dụ: Mới 99% fullbox, trầy nhẹ viền, lỗi nhẹ màn hình..."
                />
                </div>
              )}
            </div>
          </div>
          <Textarea name="description" label="Mô tả thiết bị" required minLength={10} rows={5}
            defaultValue={listing?.description} placeholder="Tình trạng sử dụng, phụ kiện đi kèm, lỗi hoặc trầy xước nếu có..."
            helperText="Ít nhất 10 ký tự. Nêu rõ các lỗi của thiết bị nếu có." />
        </Card>
        <Card className="space-y-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900">Thông số &amp; hình ảnh</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {SPEC_FIELDS.map(([key, label, placeholder]) => (
              <Input key={key} name={`spec-${key}`} label={label} placeholder={placeholder} defaultValue={initialSpecs[key]} />
            ))}
          </div>
          <div className="space-y-3">
            <Input id="listing-image-files" type="file" label="Tải ảnh thiết bị" multiple
              accept={ALLOWED_IMAGE_MIMES.join(",")} onChange={handleUpload} error={uploadError}
              disabled={images.length >= MAX_FILES}
              className="file:mr-3 file:rounded-md file:border-0 file:bg-[#f5ece4] file:px-3 file:py-1 file:font-semibold file:text-[#7c4a2d]"
              helperText={`JPG, PNG hoặc WebP. Tối đa ${MAX_FILE_SIZE_BYTES / 1024 ** 2} MB mỗi ảnh · ${images.length}/${MAX_FILES} ảnh.`} />
            {uploading && <p role="status" className="text-sm text-slate-600">Đang tải ảnh...</p>}
            {images.length > 0 && (
              <ul aria-label="Ảnh thiết bị" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {images.map((image, index) => (
                  <li key={`${image}-${index}`} className="overflow-hidden rounded-xl border border-slate-200">
                    <img src={image} alt={`Ảnh thiết bị ${index + 1}`} referrerPolicy="no-referrer"
                      className="aspect-[4/3] w-full bg-slate-100 object-contain" />
                    <div className="flex flex-wrap items-center gap-1 p-2">
                      {index === 0 ? <span className="px-2 text-xs font-semibold text-[#7c4a2d]">Ảnh bìa</span>
                        : <Button size="sm" variant="outline" aria-label={`Đặt ảnh ${index + 1} làm ảnh bìa`}
                          onClick={() => setImages((current) => [image, ...current.filter((_, i) => i !== index)])}>
                          Đặt làm ảnh bìa
                        </Button>}
                      <Button size="sm" variant="ghost" aria-label={`Gỡ ảnh ${index + 1}`} onClick={() => {
                        setImages((current) => current.filter((_, i) => i !== index));
                        setUploadError("");
                      }}>Gỡ ảnh</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
        <Card className="space-y-4 border-violet-200 bg-violet-50/30 sm:p-6">
          <label className="flex cursor-pointer items-start gap-3">
            <input name="allowExchange" type="checkbox" checked={allowExchange} onChange={(event) => setAllowExchange(event.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 accent-violet-600" />
            <span>
              <span className="block text-sm font-bold text-slate-900">Nhận trao đổi thiết bị</span>
              <span className="mt-1 block text-sm text-slate-500">Cho phép người khác đề nghị đổi thiết bị với bạn.</span>
            </span>
          </label>
          {allowExchange && (
            <Textarea name="exchangePreference" label="Thiết bị mong muốn trao đổi" rows={2}
              defaultValue={listing?.exchangePreference ?? ""} placeholder="Ví dụ: máy tính bảng, có thể thỏa thuận bù tiền" />
          )}
        </Card>
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-5">
          {onCancel ? <Button variant="outline" onClick={onCancel}>Hủy chỉnh sửa</Button>
            : <Link href="/seller/listings" className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Tin đăng của tôi</Link>}
          <Button type="submit" size="lg" disabled={pending || catalogLoading || Boolean(catalogError) || (categories.length === 0 && categoryId !== CUSTOM_OPTION_VALUE)}>
            {pending ? "Đang lưu..." : listing ? "Lưu thay đổi" : "Đăng tin ngay"}
          </Button>
        </div>
      </fieldset>
      {!catalogLoading && !catalogError && categories.length === 0 && (
        <p role="alert" className="text-sm text-amber-700">Chưa có danh mục thiết bị. Vui lòng thử lại sau.</p>
      )}
    </form>
  );
}
