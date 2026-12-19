import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startNotificationPolling } from "@/features/notification/hooks/use-notification-polling";
import { GET } from "@/app/api/notifications/route";
import { PATCH as readOne } from "@/app/api/notifications/[id]/read/route";
import { PATCH as readAll } from "@/app/api/notifications/read-all/route";
import { AUTH_COOKIE_NAME, createSessionToken } from "@/lib/auth";
import { NOTIFICATION_TYPE, NOTIFICATION_TYPE_VALUES, ROLES, USER_STATUS } from "@/lib/constants";
import { NOTIFICATION_GROUPS, safeNotificationLink } from "@/features/notification/service";
import { prisma } from "@/lib/prisma";

describe("TV5-03 - lịch cập nhật thông báo", () => {
  function visibility(initiallyHidden = false) {
    let hidden = initiallyHidden;
    const listeners = new Set<() => void>();
    return {
      get hidden() { return hidden; },
      addEventListener(_type: "visibilitychange", listener: () => void) { listeners.add(listener); },
      removeEventListener(_type: "visibilitychange", listener: () => void) { listeners.delete(listener); },
      change(value: boolean) { hidden = value; listeners.forEach(listener => listener()); },
      listenerCount: () => listeners.size,
    };
  }

  it("tự cập nhật khi đứng yên; dừng khi tab ẩn và tải ngay khi trở lại", async () => {
    vi.useFakeTimers();
    const source = visibility();
    const refresh = vi.fn(async (_signal: AbortSignal) => {});
    const stop = startNotificationPolling(source, refresh);
    try {
      await vi.advanceTimersByTimeAsync(30_000);
      expect(refresh).toHaveBeenCalledTimes(3);
      source.change(true);
      await vi.advanceTimersByTimeAsync(60_000);
      expect(refresh).toHaveBeenCalledTimes(3);
      source.change(false);
      expect(refresh).toHaveBeenCalledTimes(4);
      stop();
      await vi.advanceTimersByTimeAsync(30_000);
      expect(refresh).toHaveBeenCalledTimes(4);
      expect(source.listenerCount()).toBe(0);
    } finally { stop(); vi.useRealTimers(); }
  });

  it("tab ẩn từ đầu không gọi API; hủy request khi ẩn hoặc cleanup", async () => {
    vi.useFakeTimers();
    const source = visibility(true);
    const signals: AbortSignal[] = [];
    const refresh = vi.fn((signal: AbortSignal) => {
      signals.push(signal);
      return new Promise<void>(resolve => signal.addEventListener("abort", () => resolve(), { once: true }));
    });
    const stop = startNotificationPolling(source, refresh);
    try {
      await vi.advanceTimersByTimeAsync(30_000);
      expect(refresh).not.toHaveBeenCalled();
      source.change(false);
      expect(signals[0].aborted).toBe(false);
      source.change(true);
      expect(signals[0].aborted).toBe(true);
      source.change(false);
      stop();
      expect(signals[1].aborted).toBe(true);
      await vi.advanceTimersByTimeAsync(60_000);
      expect(refresh).toHaveBeenCalledTimes(2);
    } finally { stop(); vi.useRealTimers(); }
  });

  it("request chậm không bị gọi chồng; lỗi mạng vẫn được thử lại", async () => {
    vi.useFakeTimers();
    const source = visibility();
    let finish: () => void = () => {};
    const refresh = vi.fn((_signal: AbortSignal): Promise<void> => new Promise(resolve => { finish = resolve; }));
    const stop = startNotificationPolling(source, refresh);
    try {
      await vi.advanceTimersByTimeAsync(60_000);
      expect(refresh).toHaveBeenCalledTimes(1);
      finish();
      await vi.advanceTimersByTimeAsync(15_000);
      expect(refresh).toHaveBeenCalledTimes(2);
      refresh.mockRejectedValueOnce(new Error("Mất kết nối"));
      finish();
      await vi.advanceTimersByTimeAsync(30_000);
      expect(refresh).toHaveBeenCalledTimes(4);
    } finally { stop(); vi.useRealTimers(); }
  });
});

const suffix = randomUUID();
const previousSecret = process.env.JWT_SECRET;
const userIds: string[] = [];
let ownerId: string;
let otherId: string;
let lockedId: string;
let firstId: string;
let secondId: string;
let readId: string;
let foreignId: string;

function request(method: string, path = "", userId: string | null = ownerId,
  headers: Record<string, string> = {}) {
  return new NextRequest(`http://localhost:3000/api/notifications${path}`, {
    method,
    headers: {
      Origin: "http://localhost:3000",
      ...(userId ? { Cookie: `${AUTH_COOKIE_NAME}=${createSessionToken(userId)}` } : {}),
      ...headers,
    },
  });
}

function markOne(id: string, userId: string | null = ownerId, headers: Record<string, string> = {}) {
  return readOne(request("PATCH", `/${id}/read`, userId, headers), { params: Promise.resolve({ id }) });
}

async function expectError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(await response.json()).toMatchObject({ error: { code, message: expect.any(String) } });
  expect(response.headers.get("cache-control")).toBe("no-store");
}

beforeAll(async () => {
  process.env.JWT_SECRET = randomUUID() + randomUUID();
  for (const label of ["owner", "other", "locked"]) {
    const user = await prisma.user.create({
      data: {
        email: `tv5-notify-${label}-${suffix}@example.test`, fullName: `TV5 ${label}`,
        passwordHash: "fixture-not-for-login", role: ROLES.USER,
        status: label === "locked" ? USER_STATUS.LOCKED : USER_STATUS.ACTIVE,
      }, select: { id: true },
    });
    userIds.push(user.id);
  }
  [ownerId, otherId, lockedId] = userIds;
}, 20_000);

beforeEach(async () => {
  // Chỉ dọn dữ liệu của ba tài khoản fixture, giữ nguyên thông báo mẫu.
  await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
  const ids: string[] = [];
  for (const [index, userId] of [ownerId, ownerId, ownerId, otherId].entries()) {
    const item = await prisma.notification.create({
      data: {
        userId, type: NOTIFICATION_TYPE.PURCHASE_REQUEST_RECEIVED,
        title: `Thông báo ${index}`, message: "Có yêu cầu mua mới", link: "/transactions",
        isRead: index === 2, createdAt: new Date(Date.UTC(2026, 11, 12, 0, index)),
      }, select: { id: true },
    });
    ids.push(item.id);
  }
  [firstId, secondId, readId, foreignId] = ids;
});

describe.sequential("TV5 — củng cố UC-17", () => {
  it("TV5-04: lọc kiểm duyệt kết hợp chưa đọc, số đếm và quyền sở hữu sau thao tác đọc", async () => {
    await prisma.notification.updateMany({ where: { id: { in: [firstId, readId, foreignId] } },
      data: { type: NOTIFICATION_TYPE.LISTING_APPROVED, link: "/notifications" } });
    const all = await GET(request("GET", "?group=moderation&unreadOnly=false&limit=1"));
    expect(all.status).toBe(200);
    const { data } = await all.json();
    expect(data).toMatchObject({ total: 2, unreadCount: 2, limit: 1, page: 1 });
    expect(data.items[0].id).toBe(readId);
    const unread = await (await GET(request("GET", "?group=moderation&unreadOnly=true"))).json();
    expect(unread.data).toMatchObject({ total: 1, unreadCount: 2 });
    expect(unread.data.items.map((item: { id: string }) => item.id)).toEqual([firstId]);
    expect(unread.data.items[0].link).toBe("/notifications");
    expect((await markOne(firstId)).status).toBe(200);
    const afterRead = await (await GET(request("GET", "?group=moderation&unreadOnly=true"))).json();
    expect(afterRead.data).toMatchObject({ items: [], total: 0, unreadCount: 1 });
    expect(await prisma.notification.findUnique({ where: { id: foreignId }, select: { isRead: true } }))
      .toEqual({ isRead: false });
    await expectError(await GET(request("GET", "?unreadOnly=1")), 400, "VALIDATION_ERROR");
  });

  it("TV5-04: phân trang thông báo trùng thời gian tạo có thứ tự ổn định và không lặp", async () => {
    await prisma.notification.updateMany({ where: { userId: ownerId }, data: { createdAt: new Date() } });
    const ids: string[] = [];
    for (const page of [1, 2, 3]) {
      const response = await GET(request("GET", `?page=${page}&limit=1`));
      expect(response.status).toBe(200);
      const { data } = await response.json();
      expect(data).toMatchObject({ total: 3, unreadCount: 2, page, limit: 1 });
      expect(data.items).toHaveLength(1);
      ids.push(data.items[0].id);
    }
    expect(ids).toEqual([firstId, secondId, readId].sort().reverse());
    expect(new Set(ids).size).toBe(3);
    const last = await (await GET(request("GET", "?page=4&limit=1"))).json();
    expect(last.data).toMatchObject({ total: 3, unreadCount: 2, items: [] });
    for (const link of ["/\\evil.com", "/%5Cevil.com", "/%2F%2Fevil.com", "//evil.com", "/notifications/unknown"]) {
      expect(safeNotificationLink(link)).toBe("/");
    }
  });

  it("TC-17.1.5-1 [AC-17.1.5]: hai PATCH đọc đồng thời cùng thành công và không làm sai chủ", async () => {
    const responses = await Promise.all([markOne(firstId), markOne(firstId)]);
    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    expect(await prisma.notification.findUnique({ where: { id: firstId }, select: { isRead: true } })).toEqual({ isRead: true });
    expect(await prisma.notification.findUnique({ where: { id: foreignId }, select: { isRead: true } })).toEqual({ isRead: false });
    expect((await (await GET(request("GET"))).json()).data.unreadCount).toBe(1);
  }, 20_000);

  it("TC-17.1.5-2 [AC-17.1.5]: thông báo đến sau read-all vẫn chưa đọc", async () => {
    expect((await readAll(request("PATCH", "/read-all"))).status).toBe(200);
    const fresh = await prisma.notification.create({ data: {
      userId: ownerId, type: NOTIFICATION_TYPE.NEW_CHAT_MESSAGE, title: "Tin mới", message: "Sau read-all", link: "/chat",
    }, select: { id: true } });
    const { data } = await (await GET(request("GET", "?unreadOnly=true"))).json();
    expect(data.unreadCount).toBe(1);
    expect(data.items.map((item: { id: string }) => item.id)).toEqual([fresh.id]);
    expect(data.items[0].isRead).toBe(false);
  });

  it("TC-17.1.1-9 [AC-17.1.1]: limit 100 và 101 cùng được giới hạn tối đa 100", async () => {
    for (const limit of [100, 101]) {
      const response = await GET(request("GET", `?limit=${limit}`));
      expect(response.status).toBe(200);
      const { data } = await response.json();
      expect(data.limit).toBe(100);
      expect(data.total).toBe(3);
      expect(data.items).toHaveLength(3);
    }
  });

  it("TC-17.1.1-1 [AC-17.1.1]: nhóm loại bao phủ đủ 18 type; lọc không làm sai badge hay lộ người khác", async () => {
    expect(Object.values(NOTIFICATION_GROUPS).flat().sort()).toEqual([...NOTIFICATION_TYPE_VALUES].sort());
    await prisma.notification.create({ data: {
      userId: ownerId, type: NOTIFICATION_TYPE.NEW_CHAT_MESSAGE, title: "Chat", message: "Tin nhắn mới", link: "/chat",
    }, select: { id: true } });
    const chat = await (await GET(request("GET", "?group=chat&unreadOnly=true&limit=1"))).json();
    expect(chat.data).toMatchObject({ total: 1, unreadCount: 3, page: 1, limit: 1 });
    expect(chat.data.items[0]).toMatchObject({ type: NOTIFICATION_TYPE.NEW_CHAT_MESSAGE, link: "/chat" });
    const purchase = await (await GET(request("GET", "?group=purchase&limit=1&page=2"))).json();
    expect(purchase.data).toMatchObject({ total: 3, unreadCount: 3 });
    const empty = await (await GET(request("GET", "?group=exchange"))).json();
    expect(empty.data).toMatchObject({ total: 0, items: [], unreadCount: 3 });
    await expectError(await GET(request("GET", "?group=invalid")), 400, "VALIDATION_ERROR");
    await expectError(await GET(request("GET", "?group=__proto__")), 400, "VALIDATION_ERROR");
  });

  it("TC-17.1.3-1 [AC-17.1.3]: link không an toàn bị chặn, tin đã xóa về danh sách; không sửa bản ghi", async () => {
    for (const link of ["https://evil.example", "//evil.example", "/\\evil.example", "/%5cevil.example", "/%2f%2fevil.example", "/%0aevil", "/seller/shop", "/bad%ZZ"]) {
      expect(safeNotificationLink(link)).toBe("/");
    }
    for (const link of ["/transactions", "/exchanges", "/buyer/requests", "/profile", "/chat?conversation=test", "/notifications", "/notifications?unreadOnly=true"]) {
      expect(safeNotificationLink(link)).toBe(link);
    }
    await prisma.notification.update({ where: { id: firstId }, data: { link: `/listings/missing-${suffix}` }, select: { id: true } });
    await prisma.notification.update({ where: { id: secondId }, data: { link: "//evil.example" }, select: { id: true } });
    const { data } = await (await GET(request("GET"))).json();
    expect(data.items.find((item: { id: string }) => item.id === firstId).link).toBe("/listings");
    expect(data.items.find((item: { id: string }) => item.id === secondId).link).toBe("/");
    expect(await prisma.notification.findUnique({ where: { id: firstId }, select: { link: true, isRead: true } }))
      .toEqual({ link: `/listings/missing-${suffix}`, isRead: false });
  });

  it("TV5-02: nhóm giao dịch gộp mua và trao đổi, giữ phân trang và phạm vi người nhận", async () => {
    await prisma.notification.createMany({ data: [
      { userId: ownerId, type: NOTIFICATION_TYPE.EXCHANGE_OFFER_RECEIVED, title: "Trao đổi", message: "Đề nghị mới", link: "/exchanges" },
      { userId: ownerId, type: NOTIFICATION_TYPE.NEW_CHAT_MESSAGE, title: "Chat", message: "Tin nhắn", link: "/chat" },
    ] });
    const response = await GET(request("GET", "?group=transaction&unreadOnly=true&limit=2"));
    expect(response.status).toBe(200);
    const { data } = await response.json();
    expect(data).toMatchObject({ total: 3, unreadCount: 4, page: 1, limit: 2 });
    expect(data.items).toHaveLength(2);
    expect(data.items.some((item: { type: string }) => item.type === NOTIFICATION_TYPE.EXCHANGE_OFFER_RECEIVED)).toBe(true);
    expect(data.items.every((item: { type: string; isRead: boolean }) =>
      item.type !== NOTIFICATION_TYPE.NEW_CHAT_MESSAGE && !item.isRead)).toBe(true);
    const secondPage = await (await GET(request("GET", "?group=transaction&unreadOnly=true&limit=2&page=2"))).json();
    expect(secondPage.data.total).toBe(3);
    expect(secondPage.data.items).toHaveLength(1);
    expect(safeNotificationLink("/notifications-evil")).toBe("/");
    expect(safeNotificationLink("/notifications/unknown")).toBe("/");
  });
});

afterAll(async () => {
  try {
    await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

describe.sequential("F05 — API thông báo cá nhân Sprint 3", () => {
  it("TC-F05-04-01-01-1 [AC-F05-04-01-01]: danh sách cá nhân, số đếm và phân trang", async () => {
    const response = await GET(request("GET", `?userId=${otherId}`));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const { data } = await response.json();
    expect(data).toMatchObject({ page: 1, limit: 10, total: 3, unreadCount: 2 });
    expect(data.items.map((item: { id: string }) => item.id)).toEqual([readId, secondId, firstId]);
    expect(Object.keys(data.items[0]).sort()).toEqual(["id", "type", "title", "message", "link", "isRead", "createdAt"].sort());
    const page = await (await GET(request("GET", "?page=2&limit=2"))).json();
    expect(page.data).toMatchObject({ page: 2, limit: 2, total: 3, unreadCount: 2 });
    expect(page.data.items.map((item: { id: string }) => item.id)).toEqual([firstId]);
    const empty = await (await GET(request("GET", "?page=3&limit=2"))).json();
    expect(empty.data.items).toEqual([]);
    const small = await (await GET(request("GET", "?page=0.5&limit=0.5"))).json();
    expect(small.data).toMatchObject({ page: 1, limit: 10 });
    await expectError(await GET(request("GET", "?page=1e30")), 400, "VALIDATION_ERROR");
  });

  it("TC-F05-04-01-02-1 [AC-F05-04-01-02]: chỉ chưa đọc, total và badge độc lập với trang", async () => {
    const { data } = await (await GET(request("GET", "?unreadOnly=true&limit=1&page=2"))).json();
    expect(data).toMatchObject({ page: 2, limit: 1, total: 2, unreadCount: 2 });
    expect(data.items.map((item: { id: string }) => item.id)).toEqual([firstId]);
    const all = await (await GET(request("GET", "?unreadOnly=false"))).json();
    expect(all.data.total).toBe(3);
    await expectError(await GET(request("GET", "?unreadOnly=invalid")), 400, "VALIDATION_ERROR");
  });

  it("TC-F05-04-01-03-1 [AC-F05-04-01-03]: đọc một tin và gọi lại an toàn", async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await markOne(firstId);
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await response.json()).toEqual({ data: { id: firstId, isRead: true } });
    }
    expect(await prisma.notification.findUnique({ where: { id: firstId }, select: { isRead: true } }))
      .toEqual({ isRead: true });
    const { data } = await (await GET(request("GET"))).json();
    expect(data.unreadCount).toBe(1);
  });

  it("TC-F05-04-01-03-2 [AC-F05-04-01-03]: sai chủ trả 403, thiếu tin trả 404", async () => {
    await expectError(await markOne(foreignId), 403, "FORBIDDEN");
    await expectError(await markOne(`missing-${suffix}`), 404, "NOT_FOUND");
    expect(await prisma.notification.findUnique({ where: { id: foreignId }, select: { isRead: true } }))
      .toEqual({ isRead: false });
  });

  it("TC-F05-04-01-04-1 [AC-F05-04-01-04]: đọc tất cả chỉ trong tài khoản hiện tại", async () => {
    const response = await readAll(request("PATCH", "/read-all"));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ data: { updatedCount: 2 } });
    expect(await (await readAll(request("PATCH", "/read-all"))).json()).toEqual({ data: { updatedCount: 0 } });
    expect(await prisma.notification.count({ where: { userId: ownerId, isRead: false } })).toBe(0);
    expect(await prisma.notification.findUnique({ where: { id: foreignId }, select: { isRead: true } }))
      .toEqual({ isRead: false });
    const { data } = await (await GET(request("GET", "?unreadOnly=true"))).json();
    expect(data).toMatchObject({ items: [], unreadCount: 0, total: 0 });
  });

  it("TC-F05-04-01-05-1 [AC-F05-04-01-05]: chặn Guest, LOCKED và nguồn PATCH không hợp lệ", async () => {
    for (const [userId, status, code] of [[null, 401, "UNAUTHENTICATED"], [lockedId, 403, "FORBIDDEN"]] as const) {
      await expectError(await GET(request("GET", "", userId)), status, code);
      await expectError(await markOne(firstId, userId), status, code);
      await expectError(await readAll(request("PATCH", "/read-all", userId)), status, code);
    }
    const headers = { Origin: "https://other.example" };
    await expectError(await markOne(firstId, ownerId, headers), 403, "FORBIDDEN");
    await expectError(await readAll(request("PATCH", "/read-all", ownerId, headers)), 403, "FORBIDDEN");
    expect(await prisma.notification.count({ where: { userId: ownerId, isRead: false } })).toBe(2);
  });
});
