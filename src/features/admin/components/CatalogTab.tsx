"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";

type CatalogKind = "categories" | "brands";

interface CatalogItem {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
  logoUrl?: string | null;
  listingCount?: number;
  _count?: {
    listings?: number;
  };
}

interface ApiEnvelope<T> {
  data?: T;
  error?: {
    code?: string;
    message?: string;
  };
}

function extractItems(payload: unknown): CatalogItem[] {
  if (Array.isArray(payload)) return payload as CatalogItem[];
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as CatalogItem[];
    if (Array.isArray(obj.items)) return obj.items as CatalogItem[];
  }
  return [];
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object") {
    const err = (payload as ApiEnvelope<unknown>).error;
    if (err && typeof err.message === "string" && err.message.trim()) {
      return err.message;
    }
    if (typeof (payload as { message?: unknown }).message === "string") {
      return (payload as { message: string }).message;
    }
  }
  return fallback;
}

export function CatalogTab() {
  const [activeKind, setActiveKind] = useState<CatalogKind>("categories");
  const [categories, setCategories] = useState<CatalogItem[]>([]);
  const [brands, setBrands] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Form tạo mới
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newExtra, setNewExtra] = useState("");

  // Form chỉnh sửa tại dòng
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editExtra, setEditExtra] = useState("");

  // Form hợp nhất (merge)
  const [mergingItem, setMergingItem] = useState<CatalogItem | null>(null);
  const [mergeTargetId, setMergeTargetId] = useState("");

  // Xác nhận xóa
  const [deletingItem, setDeletingItem] = useState<CatalogItem | null>(null);

  const isCategory = activeKind === "categories";
  const label = isCategory ? "danh mục" : "thương hiệu";
  const labelCap = isCategory ? "Danh mục" : "Thương hiệu";
  const items = isCategory ? categories : brands;

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [catRes, brandRes] = await Promise.all([
        fetch("/api/categories", { cache: "no-store" }),
        fetch("/api/brands", { cache: "no-store" }),
      ]);
      const [catJson, brandJson] = await Promise.all([
        catRes.json().catch(() => null),
        brandRes.json().catch(() => null),
      ]);
      if (!catRes.ok) {
        throw new Error(extractErrorMessage(catJson, "Không tải được danh mục."));
      }
      if (!brandRes.ok) {
        throw new Error(extractErrorMessage(brandJson, "Không tải được thương hiệu."));
      }
      setCategories(extractItems(catJson));
      setBrands(extractItems(brandJson));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải dữ liệu catalog.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) || item.slug.toLowerCase().includes(q),
    );
  }, [items, search]);

  const resetForms = () => {
    setEditingId(null);
    setMergingItem(null);
    setMergeTargetId("");
    setDeletingItem(null);
    setError(null);
  };

  const handleSwitchKind = (kind: CatalogKind) => {
    setActiveKind(kind);
    setSearch("");
    setNewName("");
    setNewSlug("");
    setNewExtra("");
    setNotice(null);
    resetForms();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) {
      setError(`Vui lòng nhập tên ${label}.`);
      return;
    }

    setBusyKey("create");
    setError(null);
    setNotice(null);
    try {
      const payload: Record<string, string> = { name };
      if (newSlug.trim()) payload.slug = newSlug.trim();
      if (newExtra.trim()) {
        payload[isCategory ? "icon" : "logoUrl"] = newExtra.trim();
      }

      const res = await fetch(`/api/${activeKind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(extractErrorMessage(json, `Không thể tạo ${label}.`));
      }

      setNewName("");
      setNewSlug("");
      setNewExtra("");
      setNotice(`Đã thêm ${label} "${name}".`);
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Lỗi khi tạo ${label}.`);
    } finally {
      setBusyKey(null);
    }
  };

  const startEdit = (item: CatalogItem) => {
    setMergingItem(null);
    setDeletingItem(null);
    setError(null);
    setNotice(null);
    setEditingId(item.id);
    setEditName(item.name);
    setEditSlug(item.slug);
    setEditExtra((isCategory ? item.icon : item.logoUrl) ?? "");
  };

  const handleSaveEdit = async (id: string) => {
    const name = editName.trim();
    if (!name) {
      setError(`Tên ${label} không được để trống.`);
      return;
    }

    setBusyKey(`edit-${id}`);
    setError(null);
    setNotice(null);
    try {
      const payload: Record<string, string | null> = { name };
      if (editSlug.trim()) payload.slug = editSlug.trim();
      payload[isCategory ? "icon" : "logoUrl"] = editExtra.trim() || null;

      const res = await fetch(`/api/${activeKind}/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(extractErrorMessage(json, `Không thể cập nhật ${label}.`));
      }

      setEditingId(null);
      setNotice(`Đã cập nhật ${label} "${name}".`);
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Lỗi khi cập nhật ${label}.`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    const target = deletingItem;

    setBusyKey(`delete-${target.id}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/${activeKind}/${encodeURIComponent(target.id)}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          extractErrorMessage(
            json,
            `Không thể xóa ${label}. Nếu đang có tin đăng, hãy dùng chức năng Hợp nhất.`,
          ),
        );
      }

      setDeletingItem(null);
      setNotice(`Đã xóa ${label} "${target.name}".`);
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Lỗi khi xóa ${label}.`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleConfirmMerge = async () => {
    if (!mergingItem) return;
    if (!mergeTargetId) {
      setError(`Vui lòng chọn ${label} đích để hợp nhất.`);
      return;
    }

    const source = mergingItem;
    setBusyKey(`merge-${source.id}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/${activeKind}/${encodeURIComponent(source.id)}/merge`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetId: mergeTargetId }),
        },
      );
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(extractErrorMessage(json, `Không thể hợp nhất ${label}.`));
      }

      const targetName =
        items.find((x) => x.id === mergeTargetId)?.name ?? mergeTargetId;
      setMergingItem(null);
      setMergeTargetId("");
      setNotice(`Đã hợp nhất "${source.name}" vào "${targetName}".`);
      await loadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Lỗi khi hợp nhất ${label}.`);
    } finally {
      setBusyKey(null);
    }
  };

  const mergeCandidates = mergingItem
    ? items.filter((item) => item.id !== mergingItem.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="inline-flex rounded-xl border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800"
          role="tablist"
          aria-label="Loại dữ liệu danh mục"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isCategory}
            onClick={() => handleSwitchKind("categories")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              isCategory
                ? "bg-amber-800 text-white shadow-sm dark:bg-amber-700"
                : "text-stone-700 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white"
            }`}
          >
            Danh mục ({categories.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isCategory}
            onClick={() => handleSwitchKind("brands")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              !isCategory
                ? "bg-amber-800 text-white shadow-sm dark:bg-amber-700"
                : "text-stone-700 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white"
            }`}
          >
            Thương hiệu ({brands.length})
          </button>
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Tìm ${label} theo tên hoặc slug...`}
          className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 outline-none transition focus:border-amber-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:focus:border-amber-500 sm:w-72"
        />
      </div>

      {error && !mergingItem && !deletingItem && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          {notice}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900"
      >
        <h3 className="mb-3 text-sm font-semibold text-stone-900 dark:text-stone-100">
          Thêm {label} mới
        </h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            maxLength={80}
            placeholder={`Tên ${label} *`}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-amber-700 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          />
          <input
            type="text"
            value={newSlug}
            onChange={(e) => setNewSlug(e.target.value)}
            maxLength={80}
            placeholder="Slug (tùy chọn)"
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-amber-700 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          />
          <input
            type="text"
            value={newExtra}
            onChange={(e) => setNewExtra(e.target.value)}
            maxLength={200}
            placeholder={
              isCategory
                ? "Icon path (VD: /images/cat.svg)"
                : "Logo URL (tùy chọn)"
            }
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-amber-700 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
          />
          <button
            type="submit"
            disabled={busyKey === "create"}
            className="rounded-xl bg-amber-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-amber-900 disabled:opacity-60 dark:bg-amber-700 dark:hover:bg-amber-600"
          >
            {busyKey === "create" ? "Đang thêm..." : `Thêm ${label}`}
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900">
        {loading ? (
          <div className="p-6 text-center text-sm text-stone-500 dark:text-stone-400">
            Đang tải danh sách {label}...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-6 text-center text-sm text-stone-500 dark:text-stone-400">
            Không tìm thấy {label} phù hợp.
          </div>
        ) : (
          <table className="min-w-full divide-y divide-stone-200 text-sm dark:divide-stone-800">
            <thead className="bg-stone-50 dark:bg-stone-800/70">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-stone-700 dark:text-stone-200">
                  {labelCap}
                </th>
                <th className="px-4 py-3 text-left font-semibold text-stone-700 dark:text-stone-200">
                  Slug
                </th>
                <th className="px-4 py-3 text-left font-semibold text-stone-700 dark:text-stone-200">
                  {isCategory ? "Icon" : "Logo URL"}
                </th>
                <th className="px-4 py-3 text-right font-semibold text-stone-700 dark:text-stone-200">
                  Số tin
                </th>
                <th className="px-4 py-3 text-right font-semibold text-stone-700 dark:text-stone-200">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {filteredItems.map((item) => {
                const isEditing = editingId === item.id;
                const extraValue = (isCategory ? item.icon : item.logoUrl) ?? "";
                return (
                  <tr
                    key={item.id}
                    className="hover:bg-stone-50/70 dark:hover:bg-stone-800/40"
                  >
                    <td className="px-4 py-3 text-stone-900 dark:text-stone-100">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm dark:border-stone-700 dark:bg-stone-950"
                        />
                      ) : (
                        <span className="font-medium">{item.name}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-stone-600 dark:text-stone-300">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editSlug}
                          onChange={(e) => setEditSlug(e.target.value)}
                          className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm dark:border-stone-700 dark:bg-stone-950"
                        />
                      ) : (
                        <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs dark:bg-stone-800">
                          {item.slug}
                        </code>
                      )}
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-stone-600 dark:text-stone-300">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editExtra}
                          onChange={(e) => setEditExtra(e.target.value)}
                          className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm dark:border-stone-700 dark:bg-stone-950"
                        />
                      ) : (
                        extraValue || "-"
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-stone-700 dark:text-stone-300">
                      {item.listingCount ?? item._count?.listings ?? "-"}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            disabled={busyKey === `edit-${item.id}`}
                            onClick={() => void handleSaveEdit(item.id)}
                            className="rounded-lg bg-amber-800 px-3 py-1 text-xs font-medium text-white hover:bg-amber-900 disabled:opacity-60"
                          >
                            Lưu
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg border border-stone-300 px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            disabled={items.length < 2}
                            onClick={() => {
                              setEditingId(null);
                              setDeletingItem(null);
                              setError(null);
                              setMergingItem(item);
                              const firstOther = items.find((x) => x.id !== item.id);
                              setMergeTargetId(firstOther?.id ?? "");
                            }}
                            className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                          >
                            Hợp nhất
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setMergingItem(null);
                              setError(null);
                              setDeletingItem(item);
                            }}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                          >
                            Xóa
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {mergingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Hợp nhất ${label}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-xl dark:border-stone-700 dark:bg-stone-900">
            <h4 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              Hợp nhất {label}
            </h4>
            <p className="text-sm text-stone-600 dark:text-stone-300">
              Chuyển toàn bộ tin đăng từ{" "}
              <strong className="text-stone-900 dark:text-white">
                {mergingItem.name}
              </strong>{" "}
              sang {label} đích rồi xóa mục nguồn.
            </p>
            <select
              value={mergeTargetId}
              onChange={(e) => setMergeTargetId(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-amber-700 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
            >
              {mergeCandidates.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.name} ({candidate.slug})
                </option>
              ))}
            </select>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
              >
                {error}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setMergingItem(null);
                  setMergeTargetId("");
                  setError(null);
                }}
                className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={busyKey === `merge-${mergingItem.id}` || !mergeTargetId}
                onClick={() => void handleConfirmMerge()}
                className="rounded-xl bg-amber-800 px-4 py-2 text-sm font-medium text-white hover:bg-amber-900 disabled:opacity-60"
              >
                {busyKey === `merge-${mergingItem.id}`
                  ? "Đang hợp nhất..."
                  : "Xác nhận hợp nhất"}
              </button>
            </div>
          </div>
        </div>
      )}

      {deletingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Xóa ${label}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-xl dark:border-stone-700 dark:bg-stone-900">
            <h4 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              Xác nhận xóa {label}
            </h4>
            <p className="text-sm text-stone-600 dark:text-stone-300">
              Bạn có chắc muốn xóa{" "}
              <strong className="text-stone-900 dark:text-white">
                {deletingItem.name}
              </strong>
              ? Chỉ xóa được khi không còn tin đăng nào sử dụng mục này.
            </p>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
              >
                {error}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeletingItem(null);
                  setError(null);
                }}
                className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={busyKey === `delete-${deletingItem.id}`}
                onClick={() => void handleConfirmDelete()}
                className="rounded-xl bg-rose-700 px-4 py-2 text-sm font-medium text-white hover:bg-rose-800 disabled:opacity-60"
              >
                {busyKey === `delete-${deletingItem.id}` ? "Đang xóa..." : "Xóa"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
