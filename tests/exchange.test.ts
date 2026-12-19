import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import * as notificationHelpers from "@/lib/notifications";
import { AUTH_COOKIE_NAME, createSessionToken } from "@/lib/auth";
import { POST as createOffer, GET as listOffers } from "@/app/api/exchange-offers/route";
import { PATCH as editOffer } from "@/app/api/exchange-offers/[id]/route";
import { parseExchangeSpecs, exchangeSpecLabel } from "@/features/exchange/comparison";
import { runExchangeWrite } from "@/features/exchange/write-queue";
import { POST as acceptOffer } from "@/app/api/exchange-offers/[id]/accept/route";
import { POST as rejectOffer } from "@/app/api/exchange-offers/[id]/reject/route";
import { POST as cancelOffer } from "@/app/api/exchange-offers/[id]/cancel/route";
import { listExchangeOffers, listExchangeTargets, reconcileExpiredExchangeOffers } from "@/features/exchange/service";
import { ExchangesWorkspace } from "@/features/exchange/components/ExchangesWorkspace";
import { ExchangeOfferModal } from "@/features/exchange/components/ExchangeOfferModal";
import {
  LISTING_STATUS,
  LISTING_STATUS_VALUES,
  EXCHANGE_OFFER_STATUS, PURCHASE_REQUEST_STATUS, TRANSACTION_TYPE,
  TRANSACTION_STATUS, CONDITION, ROLES, USER_STATUS, NOTIFICATION_TYPE,
} from "@/lib/constants";
import {
  EXCHANGE_PENDING_TTL_MS,
  validateCreateExchangeOffer,
  type CreateExchangeOfferInput,
} from "@/features/exchange/validation";

function createValidInput(): CreateExchangeOfferInput {
  return {
    proposerId: "user-b",
    targetListing: {
      id: "listing-x",
      sellerId: "user-a",
      status: LISTING_STATUS.ACTIVE,
      allowExchange: true,
    },
    offeredListing: {
      id: "listing-y",
      sellerId: "user-b",
      status: LISTING_STATUS.ACTIVE,
      allowExchange: false,
    },
    cashTopUp: 0,
    hasPendingOffer: false,
  };
}

describe("Validate điều kiện gửi đề nghị trao đổi", () => {
  it.each([0, 500_000, 2_147_483_647])(
    "TC-F07-01-01-01-1 [AC-F07-01-01-01]: Chấp nhận đề nghị hợp lệ với tiền bù %s VND",
    (cashTopUp) => {
      const input = createValidInput();
      input.cashTopUp = cashTopUp;

      expect(validateCreateExchangeOffer(input)).toEqual({
        valid: true,
      });
    },
  );

  it("TC-F07-01-01-02-1 [AC-F07-01-01-02]: Chặn dùng cùng một tin đăng cho cả hai thiết bị", () => {
    const input = createValidInput();
    input.offeredListing.id = input.targetListing.id;

    expect(validateCreateExchangeOffer(input)).toMatchObject({
      valid: false,
      code: "VALIDATION_ERROR",
    });
  });

  it("TC-F07-01-01-02-2 [AC-F07-01-01-02]: Chặn đề nghị trao đổi tin của chính mình", () => {
    const input = createValidInput();
    input.targetListing.sellerId = input.proposerId;

    expect(validateCreateExchangeOffer(input)).toMatchObject({
      valid: false,
      code: "FORBIDDEN",
    });
  });

  it("TC-F07-01-01-02-2 [AC-F07-01-01-02]: Chặn đem thiết bị của người khác đi trao đổi", () => {
    const input = createValidInput();
    input.offeredListing.sellerId = "user-c";

    expect(validateCreateExchangeOffer(input)).toMatchObject({
      valid: false,
      code: "FORBIDDEN",
    });
  });

  const unavailableStatuses = LISTING_STATUS_VALUES.filter(
    (status) => status !== LISTING_STATUS.ACTIVE,
  );

  it.each(unavailableStatuses)(
    "TC-F07-01-01-02-3 [AC-F07-01-01-02]: Chặn khi thiết bị mục tiêu có trạng thái %s",
    (status) => {
      const input = createValidInput();
      input.targetListing.status = status;

      expect(validateCreateExchangeOffer(input)).toMatchObject({
        valid: false,
        code: "CONFLICT",
      });
    },
  );

  it.each(unavailableStatuses)(
    "TC-F07-01-01-02-3 [AC-F07-01-01-02]: Chặn khi thiết bị đem đổi có trạng thái %s",
    (status) => {
      const input = createValidInput();
      input.offeredListing.status = status;

      expect(validateCreateExchangeOffer(input)).toMatchObject({
        valid: false,
        code: "CONFLICT",
      });
    },
  );

  it("TC-F07-01-01-02-3 [AC-F07-01-01-02]: Chặn khi tin mục tiêu không nhận trao đổi", () => {
    const input = createValidInput();
    input.targetListing.allowExchange = false;

    expect(validateCreateExchangeOffer(input)).toMatchObject({
      valid: false,
      code: "CONFLICT",
    });
  });

  it("TC-F07-01-01-01-1 [AC-F07-01-01-01]: Không bắt buộc thiết bị đem đổi bật nhận trao đổi", () => {
    const input = createValidInput();
    input.offeredListing.allowExchange = false;

    expect(validateCreateExchangeOffer(input)).toEqual({
      valid: true,
    });
  });

  it("TC-F07-01-01-02-3 [AC-F07-01-01-02]: Chặn đề nghị PENDING trùng cặp thiết bị", () => {
    const input = createValidInput();
    input.hasPendingOffer = true;

    expect(validateCreateExchangeOffer(input)).toMatchObject({
      valid: false,
      code: "CONFLICT",
    });
  });

  it.each([
    -1,
    0.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    2_147_483_648,
  ])("TC-F07-01-01-02-1 [AC-F07-01-01-02]: Chặn tiền bù không hợp lệ: %s", (cashTopUp) => {
    const input = createValidInput();
    input.cashTopUp = cashTopUp;

    expect(validateCreateExchangeOffer(input)).toMatchObject({
      valid: false,
      code: "VALIDATION_ERROR",
    });
  });

  it("TC-F07-01-01-01-1 [AC-F07-01-01-01]: Không thay đổi dữ liệu khi validate đề nghị hợp lệ", () => {
    const input = createValidInput();
    const originalInput = structuredClone(input);

    validateCreateExchangeOffer(input);

    expect(input).toEqual(originalInput);
  });

  it("TC-F07-01-01-02-3 [AC-F07-01-01-02]: Không thay đổi dữ liệu khi validate đề nghị không hợp lệ", () => {
    const input = createValidInput();
    input.hasPendingOffer = true;
    const originalInput = structuredClone(input);

    validateCreateExchangeOffer(input);

    expect(input).toEqual(originalInput);
  });
});

describe.sequential("F07 — API trao đổi với database local", () => {
  const userIds: string[] = [];
  const listingIds: string[] = [];
  let categoryId = "";
  const previousSecret = process.env.JWT_SECRET;
  let owner = "";
  let proposer = "";
  let outsider = "";
  let admin = "";

  function request(userId?: string, body?: unknown, query = "", raw?: string) {
    return new NextRequest(`http://localhost/api/exchange-offers${query}`, {
      method: body === undefined && raw === undefined ? "GET" : "POST",
      headers: {
        ...(userId ? { cookie: `${AUTH_COOKIE_NAME}=${createSessionToken(userId)}` } : {}),
        "Content-Type": "application/json",
      },
      ...(raw !== undefined ? { body: raw } : body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  }

  async function listing(sellerId: string, status: string = LISTING_STATUS.ACTIVE) {
    const row = await prisma.listing.create({
      data: { sellerId, categoryId, title: `Thiết bị TV7 ${randomUUID()}`, description: "Kiểm thử trao đổi",
        price: 1_000_000, condition: CONDITION.GOOD, allowExchange: true, status },
      select: { id: true },
    });
    listingIds.push(row.id);
    return row.id;
  }

  async function pair() {
    const x = await listing(owner);
    const y = await listing(proposer);
    const response = await createOffer(request(proposer, { targetListingId: x, offeredListingId: y, cashTopUp: 100_000 }));
    expect(response.status).toBe(201);
    const body: { data: { id: string } } = await response.json();
    return { x, y, id: body.data.id };
  }

  const context = (id: string) => ({ params: Promise.resolve({ id }) });
  const listingStatus = async (id: string) => (await prisma.listing.findUniqueOrThrow({ where: { id }, select: { status: true } })).status;
  const listingTitle = async (id: string) => (await prisma.listing.findUniqueOrThrow({ where: { id }, select: { title: true } })).title;
  const offerStatus = async (id: string) => (await prisma.exchangeOffer.findUniqueOrThrow({ where: { id }, select: { status: true } })).status;

  beforeAll(async () => {
    process.env.JWT_SECRET = "tv7-integration-secret-at-least-32-bytes";
    const suffix = randomUUID();
    for (const label of ["owner", "proposer", "outsider"]) {
      const user = await prisma.user.create({
        data: { email: `tv7-${label}-${suffix}@example.test`, fullName: `TV7 ${label}`,
          passwordHash: "fixture-not-used-for-login", role: ROLES.SELLER, status: USER_STATUS.ACTIVE },
        select: { id: true },
      });
      userIds.push(user.id);
    }
    [owner, proposer, outsider] = userIds;
    admin = (await prisma.user.create({
      data: { email: `tv7-admin-${suffix}@example.test`, fullName: "TV7 Admin",
        passwordHash: "fixture-not-used-for-login", role: ROLES.ADMIN, status: USER_STATUS.ACTIVE },
      select: { id: true },
    })).id;
    userIds.push(admin);
    categoryId = (await prisma.category.create({
      data: { name: "Danh mục fixture TV7", slug: `tv7-${suffix}` }, select: { id: true },
    })).id;
  });

  afterAll(async () => {
    // Chỉ dọn dữ liệu fixture do TV7 tạo, giữ nguyên seed và dữ liệu khác.
    await prisma.transaction.deleteMany({ where: { listingId: { in: listingIds } } });
    await prisma.purchaseRequest.deleteMany({ where: { listingId: { in: listingIds } } });
    await prisma.exchangeOffer.deleteMany({ where: { OR: [
      { targetListingId: { in: listingIds } }, { offeredListingId: { in: listingIds } },
    ] } });
    await prisma.listing.deleteMany({ where: { id: { in: listingIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    if (categoryId) await prisma.category.delete({ where: { id: categoryId }, select: { id: true } });
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });

  const notifications = (excludeIds: string[] = []) => prisma.notification.findMany({
    where: { userId: { in: userIds }, id: { notIn: excludeIds } },
    select: { id: true, userId: true, type: true, title: true, message: true, link: true, isRead: true },
    orderBy: { id: "asc" },
  });

  it("TC-F07-01-02-01-1 [AC-F07-01-02-01]: tạo 201, suy ra danh tính và chặn gửi trùng", async () => {
    const x = await listing(owner);
    const y = await listing(proposer);
    const input = { targetListingId: x, offeredListingId: y, proposerId: outsider, receiverId: outsider };
    const response = await createOffer(request(proposer, input));
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    expect(body.data).toMatchObject({ proposerId: proposer, receiverId: owner, cashTopUp: 0, status: EXCHANGE_OFFER_STATUS.PENDING });
    expect(JSON.stringify(body)).not.toContain("passwordHash");
    expect(await listingStatus(x)).toBe(LISTING_STATUS.ACTIVE);
    expect(await listingStatus(y)).toBe(LISTING_STATUS.ACTIVE);
    expect((await createOffer(request(proposer, input))).status).toBe(409);
  });

  it("TC-F07-01-02-01-2 [AC-F07-01-02-01]: phân trang sent/received và không lộ đề nghị người khác", async () => {
    await pair();
    await pair();
    for (const [actor, box] of [[proposer, "sent"], [owner, "received"]]) {
      const response = await listOffers(request(actor, undefined, `?box=${box}&page=1&limit=1`));
      const body = await response.json();
      expect(response.status).toBe(200);
      expect(body.data).toMatchObject({ page: 1, limit: 1 });
      expect(body.data.total).toBeGreaterThanOrEqual(2);
      expect(body.data.items).toHaveLength(1);
      expect(body.data.items[0]).toMatchObject({ proposerId: proposer, receiverId: owner });
      expect(body.data.items[0]).toHaveProperty("targetListing.title");
      expect(body.data.items[0]).toHaveProperty("offeredListing.title");
      expect(JSON.stringify(body)).not.toContain("passwordHash");
    }
    const empty = await (await listOffers(request(outsider))).json();
    expect(empty.data).toMatchObject({ items: [], total: 0 });
  });

  it("TC-F07-01-02-02-1 [AC-F07-01-02-02]: chặn chưa đăng nhập, JSON sai và dữ liệu sai", async () => {
    expect((await createOffer(request(undefined, {}))).status).toBe(401);
    expect((await listOffers(request())).status).toBe(401);
    expect((await createOffer(request(proposer, undefined, "", "{"))).status).toBe(400);
    for (const value of [null, [], {}, { targetListingId: "x", offeredListingId: "y", cashTopUp: "1" }]) {
      expect((await createOffer(request(proposer, value))).status).toBe(400);
    }
    expect((await createOffer(request(proposer, { targetListingId: "missing", offeredListingId: "missing-y" }))).status).toBe(404);
    expect((await listOffers(request(proposer, undefined, "?box=invalid"))).status).toBe(400);
    const x = await listing(owner);
    const y = await listing(proposer);
    expect((await createOffer(request(outsider, { targetListingId: x, offeredListingId: y }))).status).toBe(403);
    expect((await createOffer(request(proposer, { targetListingId: x, offeredListingId: y, cashTopUp: -1 }))).status).toBe(400);
  });

  it("TC-F07-02-01-01-1 [AC-F07-02-01-01]: chấp nhận khóa hai tin và tạo đúng một giao dịch", async () => {
    const { x, y, id } = await pair();
    const response = await acceptOffer(request(owner, {}), context(id));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data).toMatchObject({ type: TRANSACTION_TYPE.EXCHANGE, listingId: x,
      secondaryListingId: y, exchangeOfferId: id, buyerId: proposer, sellerId: owner,
      status: TRANSACTION_STATUS.IN_PROGRESS });
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.ACCEPTED);
    expect(await listingStatus(x)).toBe(LISTING_STATUS.IN_TRANSACTION);
    expect(await listingStatus(y)).toBe(LISTING_STATUS.IN_TRANSACTION);
    expect((await acceptOffer(request(owner, {}), context(id))).status).toBe(409);
    expect(await prisma.transaction.count({ where: { exchangeOfferId: id } })).toBe(1);
  });

  it("TC-F07-02-01-01-2 [AC-F07-02-01-01]: tự từ chối đề nghị và yêu cầu mua cạnh tranh ở cả X/Y", async () => {
    const { x, y, id } = await pair();
    const z = await listing(outsider);
    const unrelated = await listing(owner);
    const competitors: string[] = [];
    for (const [targetListingId, offeredListingId, proposerId, receiverId] of [
      [x, z, outsider, owner], [y, z, outsider, proposer],
      [z, x, owner, outsider], [z, y, proposer, outsider],
    ]) {
      const row = await prisma.exchangeOffer.create({
        data: { targetListingId, offeredListingId, proposerId, receiverId, status: EXCHANGE_OFFER_STATUS.PENDING },
        select: { id: true },
      });
      competitors.push(row.id);
    }
    const untouched = await prisma.exchangeOffer.create({
      data: { targetListingId: unrelated, offeredListingId: z, proposerId: outsider, receiverId: owner }, select: { id: true },
    });
    for (const listingId of [x, y, unrelated]) {
      await prisma.purchaseRequest.create({ data: { listingId, buyerId: outsider, offeredPrice: 0, status: PURCHASE_REQUEST_STATUS.PENDING }, select: { id: true } });
    }
    const terminal = await prisma.exchangeOffer.create({
      data: { targetListingId: x, offeredListingId: z, proposerId: outsider, receiverId: owner, status: EXCHANGE_OFFER_STATUS.CANCELLED }, select: { id: true },
    });
    expect((await acceptOffer(request(owner, {}), context(id))).status).toBe(200);
    for (const competitor of competitors) expect(await offerStatus(competitor)).toBe(EXCHANGE_OFFER_STATUS.REJECTED);
    expect(await offerStatus(untouched.id)).toBe(EXCHANGE_OFFER_STATUS.PENDING);
    expect(await offerStatus(terminal.id)).toBe(EXCHANGE_OFFER_STATUS.CANCELLED);
    const purchases = await prisma.purchaseRequest.findMany({ where: { listingId: { in: [x, y, unrelated] } }, select: { listingId: true, status: true } });
    for (const purchase of purchases) {
      expect(purchase.status).toBe(purchase.listingId === unrelated ? PURCHASE_REQUEST_STATUS.PENDING : PURCHASE_REQUEST_STATUS.REJECTED);
    }
  });

  it("TC-F07-02-01-02-1 [AC-F07-02-01-02]: không cập nhật một phần khi Y đã bị khóa", async () => {
    const { x, y, id } = await pair();
    await prisma.listing.update({ where: { id: y }, data: { status: LISTING_STATUS.IN_TRANSACTION }, select: { id: true } });
    expect((await acceptOffer(request(owner, {}), context(id))).status).toBe(409);
    expect(await listingStatus(x)).toBe(LISTING_STATUS.ACTIVE);
    expect(await listingStatus(y)).toBe(LISTING_STATUS.IN_TRANSACTION);
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.PENDING);
    expect(await prisma.transaction.count({ where: { exchangeOfferId: id } })).toBe(0);
  });

  it("TC-F07-02-01-02-2 [AC-F07-02-01-02]: chặn sai người nhận, thiếu phiên và đề nghị không tồn tại", async () => {
    const { x, id } = await pair();
    expect((await acceptOffer(request(outsider, {}), context(id))).status).toBe(403);
    expect((await acceptOffer(request(undefined, {}), context(id))).status).toBe(401);
    expect((await acceptOffer(request(owner, {}), context("missing"))).status).toBe(404);
    expect(await listingStatus(x)).toBe(LISTING_STATUS.ACTIVE);
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.PENDING);
  });

  it("TC-F07-02-02-01-1 [AC-F07-02-02-01]: reject/cancel đúng quyền, không sửa tin và chặn xử lý lại", async () => {
    for (const action of ["reject", "cancel"] as const) {
      const { x, y, id } = await pair();
      const handler = action === "reject" ? rejectOffer : cancelOffer;
      const actor = action === "reject" ? owner : proposer;
      expect((await handler(request(outsider, {}), context(id))).status).toBe(403);
      expect((await handler(request(undefined, {}), context(id))).status).toBe(401);
      expect((await handler(request(actor, {}), context("missing"))).status).toBe(404);
      // Tin có thể đổi trạng thái do luồng khác; xử lý offer không được mở khóa tin.
      await prisma.listing.update({ where: { id: x }, data: { status: LISTING_STATUS.HIDDEN }, select: { id: true } });
      expect((await handler(request(actor, {}), context(id))).status).toBe(200);
      expect(await offerStatus(id)).toBe(action === "reject" ? EXCHANGE_OFFER_STATUS.REJECTED : EXCHANGE_OFFER_STATUS.CANCELLED);
      expect(await listingStatus(x)).toBe(LISTING_STATUS.HIDDEN);
      expect(await listingStatus(y)).toBe(LISTING_STATUS.ACTIVE);
      expect((await handler(request(actor, {}), context(id))).status).toBe(409);
      expect(await prisma.transaction.count({ where: { exchangeOfferId: id } })).toBe(0);
    }
  });

  it("TC-F07-03-01-01-1 [AC-F07-03-01-01]: giao diện phân vai và ẩn thao tác khi đề nghị kết thúc", async () => {
    const { id } = await pair();
    const offers = (await listExchangeOffers(owner, "received")).filter((offer) => offer.id === id);
    const render = (actorId: string) => renderToStaticMarkup(createElement(ExchangesWorkspace, {
      currentUserId: actorId, currentUserRole: ROLES.SELLER, initialOffers: offers,
    }));
    const receiverHtml = render(owner);
    expect(receiverHtml).toContain("Đề nghị đã gửi");
    expect(receiverHtml).toContain("Đề nghị đã nhận");
    expect(receiverHtml).toContain("Máy đem đổi");
    expect(receiverHtml).toContain("Máy mục tiêu");
    expect(receiverHtml).toContain("Tiền bù kèm");
    expect(receiverHtml).toContain("Chấp nhận trao đổi");
    expect(receiverHtml).toContain("Từ chối");
    expect(receiverHtml).not.toContain("Hủy đề nghị");
    const proposerHtml = render(proposer);
    expect(proposerHtml).toContain("Hủy đề nghị");
    expect(proposerHtml).not.toContain("Chấp nhận trao đổi");
    expect(proposerHtml).not.toContain("Từ chối");
    offers[0] = { ...offers[0], status: EXCHANGE_OFFER_STATUS.CANCELLED };
    expect(render(owner)).not.toContain("Chấp nhận trao đổi");
    expect(render(proposer)).not.toContain("Hủy đề nghị");
    const empty = renderToStaticMarkup(createElement(ExchangesWorkspace, {
      currentUserId: proposer, currentUserRole: ROLES.SELLER, initialOffers: [],
    }));
    expect(empty).toContain("Chưa có đề nghị trao đổi nào");
  });

  it("TC-F07-03-01-02-1 [AC-F07-03-01-02]: modal nhận X và chỉ nạp Y ACTIVE của người đăng nhập", async () => {
    const x = await listing(owner);
    const y = await listing(proposer);
    const hiddenY = await listing(proposer, LISTING_STATUS.HIDDEN);
    const response = await listOffers(request(proposer, undefined, "?includeOwn=true"));
    const body: { data: { ownListings: { id: string }[] } } = await response.json();
    expect(response.status).toBe(200);
    const ownIds = body.data.ownListings.map((row) => row.id);
    expect(ownIds).toContain(y);
    expect(ownIds).not.toContain(x);
    expect(ownIds).not.toContain(hiddenY);
    const targets = await listExchangeTargets(proposer);
    expect(targets.map((row) => row.id)).toContain(x);
    expect(targets.map((row) => row.id)).not.toContain(y);
    await prisma.listing.update({ where: { id: x }, data: { allowExchange: false }, select: { id: true } });
    expect((await listExchangeTargets(proposer)).map((row) => row.id)).not.toContain(x);
    const html = renderToStaticMarkup(createElement(ExchangeOfferModal, {
      open: true, targetListing: { id: x, title: "Máy mục tiêu X" },
      onClose: () => {}, onCreated: () => {},
    }));
    expect(html).toContain('role="dialog"');
    expect(html).toContain("Máy mục tiêu X");
    expect(html).toContain("Thiết bị Y của bạn");
    expect(html).toContain("Tiền bạn bù thêm");
    expect(html).toContain("Đang tải thiết bị của bạn");
  });

  it("TC-F07-04-01-01-1 [AC-F07-04-01-01]: gửi thông báo chưa đọc cho đúng chủ X và bỏ qua receiver giả", async () => {
    const x = await listing(owner);
    const y = await listing(proposer);
    const previousIds = (await notifications()).map((item) => item.id);
    const response = await createOffer(request(proposer, {
      targetListingId: x, offeredListingId: y, receiverId: outsider,
    }));
    expect(response.status).toBe(201);
    const created = await notifications(previousIds);
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({
      userId: owner, type: NOTIFICATION_TYPE.EXCHANGE_OFFER_RECEIVED,
      link: "/exchanges", isRead: false,
    });
    expect(created[0].title.trim()).not.toBe("");
    expect(created[0].message.trim()).not.toBe("");
  });

  it("TC-F07-04-01-02-1 [AC-F07-04-01-02]: chấp nhận báo người gửi tới trang giao dịch", async () => {
    const { id } = await pair();
    const previousIds = (await notifications()).map((item) => item.id);
    expect((await acceptOffer(request(owner, {}), context(id))).status).toBe(200);
    const created = await notifications(previousIds);
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({
      userId: proposer, type: NOTIFICATION_TYPE.EXCHANGE_OFFER_ACCEPTED,
      link: "/transactions", isRead: false,
    });
  });

  it("TC-F07-04-01-03-1 [AC-F07-04-01-03]: từ chối báo đúng người đề nghị", async () => {
    const { id } = await pair();
    const previousIds = (await notifications()).map((item) => item.id);
    expect((await rejectOffer(request(owner, {}), context(id))).status).toBe(200);
    const created = await notifications(previousIds);
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({
      userId: proposer, type: NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED,
      link: "/exchanges", isRead: false,
    });
  });

  it("TC-F07-04-01-04-1 [AC-F07-04-01-04]: hủy đề nghị báo đúng người nhận", async () => {
    const { id } = await pair();
    const previousIds = (await notifications()).map((item) => item.id);
    expect((await cancelOffer(request(proposer, {}), context(id))).status).toBe(200);
    const created = await notifications(previousIds);
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({
      userId: owner, type: NOTIFICATION_TYPE.EXCHANGE_OFFER_CANCELLED,
      link: "/exchanges", isRead: false,
    });
  });

  it("TC-F07-04-02-01-1 [AC-F07-04-02-01]: báo auto-reject ở cả bốn vị trí X/Y, bỏ qua unrelated và terminal", async () => {
    const { x, y, id } = await pair();
    const z = await listing(outsider);
    const unrelated = await listing(owner);
    const competitors: { id: string; proposerId: string; targetListing: { title: string }; offeredListing: { title: string } }[] = [];
    for (const [targetListingId, offeredListingId, proposerId, receiverId] of [
      [x, z, outsider, owner], [y, z, outsider, proposer],
      [z, x, owner, outsider], [z, y, proposer, outsider],
    ]) {
      competitors.push(await prisma.exchangeOffer.create({
        data: { targetListingId, offeredListingId, proposerId, receiverId,
          status: EXCHANGE_OFFER_STATUS.PENDING },
        select: { id: true, proposerId: true, targetListing: { select: { title: true } }, offeredListing: { select: { title: true } } },
      }));
    }
    const untouched = await prisma.exchangeOffer.create({
      data: { targetListingId: unrelated, offeredListingId: z,
        proposerId: outsider, receiverId: owner }, select: { id: true },
    });
    const terminal = await prisma.exchangeOffer.create({
      data: { targetListingId: x, offeredListingId: z, proposerId: outsider,
        receiverId: owner, status: EXCHANGE_OFFER_STATUS.CANCELLED }, select: { id: true },
    });
    const previousIds = (await notifications()).map((item) => item.id);
    expect((await acceptOffer(request(owner, {}), context(id))).status).toBe(200);
    const created = await notifications(previousIds);
    expect(created).toHaveLength(5);
    for (const competitor of competitors) {
      expect(await offerStatus(competitor.id)).toBe(EXCHANGE_OFFER_STATUS.REJECTED);
      const matching = created.filter((item) => item.message ===
        `Đề nghị đổi ${competitor.offeredListing.title} lấy ${competitor.targetListing.title} bị từ chối vì một thiết bị đã tham gia giao dịch khác.`);
      expect(created.every((item) => !item.message.includes(competitor.id))).toBe(true);
      expect(matching).toHaveLength(1);
      // Cả bốn đề nghị đều có bên thứ ba là outsider, dù họ gửi hay nhận đề nghị.
      expect(matching[0]).toMatchObject({ userId: outsider,
        type: NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED, link: "/exchanges", isRead: false });
    }
    expect(await offerStatus(untouched.id)).toBe(EXCHANGE_OFFER_STATUS.PENDING);
    expect(await offerStatus(terminal.id)).toBe(EXCHANGE_OFFER_STATUS.CANCELLED);
    expect(created.some((item) => item.message.includes(untouched.id) || item.message.includes(terminal.id))).toBe(false);
  });

  it("TC-F07-04-02-02-1 [AC-F07-04-02-02]: báo buyer của yêu cầu mua PENDING trên cả X và Y", async () => {
    const { x, y, id } = await pair();
    const unrelated = await listing(owner);
    const requests: { id: string; buyerId: string; listingId: string }[] = [];
    for (const [listingId, buyerId] of [[x, outsider], [y, owner], [unrelated, outsider]]) {
      requests.push(await prisma.purchaseRequest.create({
        data: { listingId, buyerId, offeredPrice: 0, status: PURCHASE_REQUEST_STATUS.PENDING },
        select: { id: true, buyerId: true, listingId: true },
      }));
    }
    const terminal = await prisma.purchaseRequest.create({
      data: { listingId: x, buyerId: outsider, offeredPrice: 0,
        status: PURCHASE_REQUEST_STATUS.CANCELLED }, select: { id: true },
    });
    const previousIds = (await notifications()).map((item) => item.id);
    expect((await acceptOffer(request(owner, {}), context(id))).status).toBe(200);
    const created = await notifications(previousIds);
    expect(created).toHaveLength(3);
    for (const purchase of requests.filter((item) => item.listingId !== unrelated)) {
      const title = await listingTitle(purchase.listingId);
      const matching = created.filter((item) => item.type === NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED && item.message.includes(title));
      expect(created.every((item) => !item.message.includes(purchase.id))).toBe(true);
      expect(matching).toHaveLength(1);
      expect(matching[0]).toMatchObject({ userId: purchase.buyerId,
        type: NOTIFICATION_TYPE.PURCHASE_REQUEST_REJECTED, link: "/buyer/requests", isRead: false });
    }
    expect(created.some((item) => item.message.includes(requests[2].id) || item.message.includes(terminal.id))).toBe(false);
    expect((await prisma.purchaseRequest.findUniqueOrThrow({ where: { id: requests[2].id },
      select: { status: true } })).status).toBe(PURCHASE_REQUEST_STATUS.PENDING);
  });

  it.each(["create", "accept", "reject", "cancel"] as const)(
    "TC-F07-04-02-03-1 [AC-F07-04-02-03]: rollback nghiệp vụ và thông báo khi helper lỗi ở %s",
    async (action) => {
      const x = await listing(owner);
      const y = await listing(proposer);
      let id = "";
      let competitorId = "";
      let purchaseId = "";
      if (action !== "create") {
        const response = await createOffer(request(proposer, { targetListingId: x, offeredListingId: y }));
        id = (await response.json()).data.id;
      }
      if (action === "accept") {
        const z = await listing(outsider);
        competitorId = (await prisma.exchangeOffer.create({
          data: { targetListingId: x, offeredListingId: z, proposerId: outsider, receiverId: owner },
          select: { id: true },
        })).id;
        purchaseId = (await prisma.purchaseRequest.create({
          data: { listingId: y, buyerId: outsider, offeredPrice: 0 }, select: { id: true },
        })).id;
      }
      const before = await notifications();
      // Lỗi batch ở accept xảy ra sau thông báo ACCEPTED để kiểm tra rollback cả bản ghi đã tạo.
      const spy = vi.spyOn(notificationHelpers, action === "accept" ? "createNotifications" : "createNotification")
        .mockRejectedValueOnce(new Error("TV7 notification failure"));
      try {
        let response: Response;
        if (action === "create") {
          response = await createOffer(request(proposer, { targetListingId: x, offeredListingId: y }));
        } else {
          const handler = action === "accept" ? acceptOffer : action === "reject" ? rejectOffer : cancelOffer;
          response = await handler(request(action === "cancel" ? proposer : owner, {}), context(id));
        }
        expect(response.status).toBe(500);
        expect(spy).toHaveBeenCalledOnce();
      } finally {
        spy.mockRestore();
      }
      expect(await notifications()).toEqual(before);
      expect(await listingStatus(x)).toBe(LISTING_STATUS.ACTIVE);
      expect(await listingStatus(y)).toBe(LISTING_STATUS.ACTIVE);
      if (action === "create") {
        expect(await prisma.exchangeOffer.count({ where: { targetListingId: x, offeredListingId: y } })).toBe(0);
      } else {
        expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.PENDING);
        expect(await prisma.transaction.count({ where: { exchangeOfferId: id } })).toBe(0);
      }
      if (action === "accept") {
        expect(await offerStatus(competitorId)).toBe(EXCHANGE_OFFER_STATUS.PENDING);
        expect((await prisma.purchaseRequest.findUniqueOrThrow({ where: { id: purchaseId },
          select: { status: true } })).status).toBe(PURCHASE_REQUEST_STATUS.PENDING);
      }
    },
  );

  it("TC-F07-04-02-03-2 [AC-F07-04-02-03]: Y đã khóa thì không phát thông báo và không khóa lẻ X", async () => {
    const { x, y, id } = await pair();
    const before = await notifications();
    await prisma.listing.update({ where: { id: y }, data: { status: LISTING_STATUS.IN_TRANSACTION }, select: { id: true } });
    expect((await acceptOffer(request(owner, {}), context(id))).status).toBe(409);
    expect(await notifications()).toEqual(before);
    expect(await listingStatus(x)).toBe(LISTING_STATUS.ACTIVE);
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.PENDING);
  });

  it("TC-F07-04-02-04-1 [AC-F07-04-02-04]: không phát thông báo cho request thiếu phiên, sai quyền, dữ liệu hoặc ID", async () => {
    const { x, y, id } = await pair();
    const before = await notifications();
    expect((await createOffer(request(undefined, {}))).status).toBe(401);
    expect((await createOffer(request(proposer, { targetListingId: x, offeredListingId: y, cashTopUp: -1 }))).status).toBe(400);
    expect((await createOffer(request(outsider, { targetListingId: x, offeredListingId: y }))).status).toBe(403);
    for (const handler of [acceptOffer, rejectOffer, cancelOffer]) {
      expect((await handler(request(undefined, {}), context(id))).status).toBe(401);
      expect((await handler(request(outsider, {}), context(id))).status).toBe(403);
      expect((await handler(request(owner, {}), context("missing-notification-offer"))).status).toBe(404);
    }
    expect(await notifications()).toEqual(before);
  });

  it.each(["accept", "reject", "cancel"] as const)(
    "TC-F07-04-02-05-1 [AC-F07-04-02-05]: gửi trùng và lặp %s không nhân đôi thông báo",
    async (action) => {
      const { x, y, id } = await pair();
      const beforeDuplicate = await notifications();
      expect((await createOffer(request(proposer, { targetListingId: x, offeredListingId: y }))).status).toBe(409);
      expect(await notifications()).toEqual(beforeDuplicate);
      const handler = action === "accept" ? acceptOffer : action === "reject" ? rejectOffer : cancelOffer;
      const actor = action === "cancel" ? proposer : owner;
      expect((await handler(request(actor, {}), context(id))).status).toBe(200);
      const beforeRepeat = await notifications();
      expect((await handler(request(actor, {}), context(id))).status).toBe(409);
      expect(await notifications()).toEqual(beforeRepeat);
    },
  );


  it.each([
    [-1, 400], [0, 201], [1, 201], [2_147_483_646, 201],
    [2_147_483_647, 201], [2_147_483_648, 400], [0.5, 400],
  ])("TC-21.1.3-1 [AC-21.1.3]: API kiểm tra biên tiền bù %s -> %s", async (cashTopUp, status) => {
    const x = await listing(owner);
    const y = await listing(proposer);
    const response = await createOffer(request(proposer, { targetListingId: x, offeredListingId: y, cashTopUp }));
    expect(response.status).toBe(status);
    if (status === 201) expect((await response.json()).data.cashTopUp).toBe(cashTopUp);
    else expect(await prisma.exchangeOffer.count({ where: { offeredListingId: y } })).toBe(0);
  });

  it("TC-21.1.3-2 [AC-21.1.3]: ADMIN bị chặn toàn bộ API kể cả đọc và không phát thông báo", async () => {
    const { x, y, id } = await pair();
    const before = await notifications();
    for (const response of [
      await listOffers(request(admin)),
      await createOffer(request(admin, { targetListingId: x, offeredListingId: y })),
      await acceptOffer(request(admin, {}), context(id)),
      await rejectOffer(request(admin, {}), context(id)),
      await cancelOffer(request(admin, {}), context(id)),
    ]) {
      expect(response.status).toBe(403);
      expect((await response.json()).error.code).toBe("FORBIDDEN");
    }
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.PENDING);
    expect(await notifications()).toEqual(before);
  });

  it("TC-21.1.1-2 [AC-21.1.1]: USER gửi máy ACTIVE không bật allowExchange và hiển thị quy ước tiền bù", async () => {
    const x = await listing(owner);
    const y = await listing(proposer);
    await prisma.user.update({ where: { id: proposer }, data: { role: ROLES.USER } });
    await prisma.listing.update({ where: { id: y }, data: { allowExchange: false } });
    try {
      const response = await createOffer(request(proposer, { targetListingId: x, offeredListingId: y, cashTopUp: 0 }));
      expect(response.status).toBe(201);
      const html = renderToStaticMarkup(createElement(ExchangeOfferModal, {
        open: true, targetListing: { id: x, title: await listingTitle(x) }, onClose: () => {}, onCreated: () => {},
      }));
      expect(html).toContain("Tiền bù do bạn trả cho người nhận");
      expect(html).toContain("nhờ bên kia gửi đề nghị ngược lại");
      expect(html).toContain("không cần bật Nhận trao đổi");
    } finally {
      await prisma.user.update({ where: { id: proposer }, data: { role: ROLES.SELLER } });
    }
  });

  it("TC-21.1.3-3 [AC-21.1.3]: chặn tự đổi 403 và tin mục tiêu không nhận trao đổi 409", async () => {
    const x = await listing(owner);
    const ownedY = await listing(owner);
    expect((await createOffer(request(owner, { targetListingId: x, offeredListingId: ownedY }))).status).toBe(403);
    const y = await listing(proposer);
    await prisma.listing.update({ where: { id: x }, data: { allowExchange: false } });
    expect((await createOffer(request(proposer, { targetListingId: x, offeredListingId: y }))).status).toBe(409);
    expect(await prisma.exchangeOffer.count({ where: { targetListingId: x } })).toBe(0);
  });

  it("TC-21.1.5-1 [AC-21.1.5]: chặn cặp thiết bị PENDING ngược chiều", async () => {
    const { x, y } = await pair();
    const before = await notifications();
    const reverse = await createOffer(request(owner, { targetListingId: y, offeredListingId: x }));
    expect(reverse.status).toBe(409);
    expect((await reverse.json()).error.code).toBe("CONFLICT");
    expect(await notifications()).toEqual(before);
  });

  it.each(["same", "reverse"] as const)(
    "TC-21.1.5-2 [AC-21.1.5]: hai request đồng thời %s chỉ tạo một đề nghị", async (direction) => {
      const x = await listing(owner);
      const y = await listing(proposer);
      const first = () => createOffer(request(proposer, { targetListingId: x, offeredListingId: y }));
      const second = direction === "same" ? first
        : () => createOffer(request(owner, { targetListingId: y, offeredListingId: x }));
      const responses = await Promise.all([first(), second()]);
      expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
      expect(await prisma.exchangeOffer.count({ where: { status: EXCHANGE_OFFER_STATUS.PENDING, OR: [
        { targetListingId: x, offeredListingId: y }, { targetListingId: y, offeredListingId: x },
      ] } })).toBe(1);
    },
  );

  it("TC-21.1.5-3 [AC-21.1.5]: máy Y có tối đa 5 đề nghị, hủy một đề nghị thì gửi tiếp được", async () => {
    const y = await listing(proposer);
    let firstId = "";
    for (let index = 0; index < 5; index++) {
      const x = await listing(owner);
      const response = await createOffer(request(proposer, { targetListingId: x, offeredListingId: y }));
      expect(response.status).toBe(201);
      if (index === 0) firstId = (await response.json()).data.id;
    }
    const sixth = await listing(owner);
    const before = await notifications();
    expect((await createOffer(request(proposer, { targetListingId: sixth, offeredListingId: y }))).status).toBe(409);
    expect(await notifications()).toEqual(before);
    expect((await cancelOffer(request(proposer, {}), context(firstId))).status).toBe(200);
    expect((await createOffer(request(proposer, { targetListingId: sixth, offeredListingId: y }))).status).toBe(201);
    expect(await prisma.exchangeOffer.count({ where: { offeredListingId: y, status: EXCHANGE_OFFER_STATUS.PENDING } })).toBe(5);
  });

  it("TC-21.1.5-4 [AC-21.1.5]: tranh suất thứ 5 không vượt giới hạn spam", async () => {
    const y = await listing(proposer);
    for (let index = 0; index < 4; index++) {
      const x = await listing(owner);
      expect((await createOffer(request(proposer, { targetListingId: x, offeredListingId: y }))).status).toBe(201);
    }
    const x = await listing(owner);
    const z = await listing(owner);
    const responses = await Promise.all([x, z].map((targetListingId) =>
      createOffer(request(proposer, { targetListingId, offeredListingId: y }))));
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    expect(await prisma.exchangeOffer.count({ where: { offeredListingId: y, status: EXCHANGE_OFFER_STATUS.PENDING } })).toBe(5);
  });

  it.each(["reject", "cancel"] as const)(
    "TC-21.2.1-2 [AC-21.2.1]: thông báo %s dùng đúng hai tên thiết bị, không chứa mã đơn", async (action) => {
      const { x, y, id } = await pair();
      const before = (await notifications()).map((item) => item.id);
      const handler = action === "reject" ? rejectOffer : cancelOffer;
      expect((await handler(request(action === "reject" ? owner : proposer, {}), context(id))).status).toBe(200);
      const created = await notifications(before);
      expect(created).toHaveLength(1);
      expect(created[0].message).toContain(await listingTitle(x));
      expect(created[0].message).toContain(await listingTitle(y));
      expect(created[0].message).not.toContain(id);
      expect(created[0].message).not.toContain(x);
      expect(created[0].message).not.toContain(y);
    },
  );

  it("TC-21.3.1-1 [AC-21.3.1]: đúng mốc 7 ngày tự CANCELLED, báo hai bên và không báo lặp", async () => {
    const { x, y, id } = await pair();
    const now = new Date();
    await prisma.exchangeOffer.update({ where: { id }, data: { createdAt: new Date(now.getTime() - EXCHANGE_PENDING_TTL_MS) } });
    const before = (await notifications()).map((item) => item.id);
    expect(await reconcileExpiredExchangeOffers(proposer, now)).toBe(1);
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.CANCELLED);
    expect(await listingStatus(x)).toBe(LISTING_STATUS.ACTIVE);
    expect(await listingStatus(y)).toBe(LISTING_STATUS.ACTIVE);
    const created = await notifications(before);
    expect(created).toHaveLength(2);
    expect(created.map((item) => item.userId).sort()).toEqual([owner, proposer].sort());
    for (const item of created) {
      expect(item).toMatchObject({ type: NOTIFICATION_TYPE.EXCHANGE_OFFER_CANCELLED, link: "/exchanges", isRead: false });
      expect(item.message).toContain(await listingTitle(x));
      expect(item.message).toContain(await listingTitle(y));
      expect(item.message).not.toContain(id);
    }
    expect(await reconcileExpiredExchangeOffers(owner, now)).toBe(0);
    expect(await notifications(before)).toEqual(created);
  });

  it("TC-21.3.2-1 [AC-21.3.2]: trước hạn 1ms và đề nghị terminal không bị đối soát", async () => {
    const { id } = await pair();
    const now = new Date();
    await prisma.exchangeOffer.update({ where: { id }, data: { createdAt: new Date(now.getTime() - EXCHANGE_PENDING_TTL_MS + 1) } });
    expect(await reconcileExpiredExchangeOffers(owner, now)).toBe(0);
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.PENDING);
    for (const status of [EXCHANGE_OFFER_STATUS.ACCEPTED, EXCHANGE_OFFER_STATUS.REJECTED, EXCHANGE_OFFER_STATUS.CANCELLED]) {
      await prisma.exchangeOffer.update({ where: { id }, data: { status, createdAt: new Date(now.getTime() - EXCHANGE_PENDING_TTL_MS - 1) } });
      expect(await reconcileExpiredExchangeOffers(owner, now)).toBe(0);
      expect(await offerStatus(id)).toBe(status);
    }
  });

  it("TC-21.3.3-1 [AC-21.3.3]: đối soát chỉ tác động đề nghị của người truy cập", async () => {
    const { id } = await pair();
    await prisma.exchangeOffer.update({ where: { id }, data: { createdAt: new Date(Date.now() - EXCHANGE_PENDING_TTL_MS - 1000) } });
    expect(await reconcileExpiredExchangeOffers(outsider)).toBe(0);
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.PENDING);
    const response = await listOffers(request(owner, undefined, "?box=received&limit=100"));
    expect(response.status).toBe(200);
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.CANCELLED);
  });

  it("TC-21.3.5-1 [AC-21.3.5]: thông báo lỗi thì rollback cả đối soát hết hạn", async () => {
    const { id } = await pair();
    await prisma.exchangeOffer.update({ where: { id }, data: { createdAt: new Date(Date.now() - EXCHANGE_PENDING_TTL_MS - 1000) } });
    const before = await notifications();
    const spy = vi.spyOn(notificationHelpers, "createNotifications").mockRejectedValueOnce(new Error("TV7 expiry notification failure"));
    try {
      await expect(reconcileExpiredExchangeOffers(owner)).rejects.toThrow("TV7 expiry notification failure");
    } finally { spy.mockRestore(); }
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.PENDING);
    expect(await notifications()).toEqual(before);
    // Dọn bằng đường nghiệp vụ để không ảnh hưởng những case tiếp theo.
    await reconcileExpiredExchangeOffers(owner);
  });

  it("TC-21.3.1-2 [AC-21.3.1]: tạo mới tự giải phóng cặp cũ đã hết hạn", async () => {
    const { x, y, id } = await pair();
    await prisma.exchangeOffer.update({ where: { id }, data: { createdAt: new Date(Date.now() - EXCHANGE_PENDING_TTL_MS - 1000) } });
    expect((await createOffer(request(proposer, { targetListingId: x, offeredListingId: y }))).status).toBe(201);
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.CANCELLED);
    expect(await prisma.exchangeOffer.count({ where: { targetListingId: x, offeredListingId: y, status: EXCHANGE_OFFER_STATUS.PENDING } })).toBe(1);
  });

  it.each(["accept", "reject", "cancel"] as const)(
    "TC-22.1.5-3 [AC-22.1.5]: %s đề nghị hết hạn trả 409 nhưng giữ kết quả tự hủy", async (action) => {
      const { x, y, id } = await pair();
      await prisma.exchangeOffer.update({ where: { id }, data: { createdAt: new Date(Date.now() - EXCHANGE_PENDING_TTL_MS - 1000) } });
      const handler = action === "accept" ? acceptOffer : action === "reject" ? rejectOffer : cancelOffer;
      expect((await handler(request(action === "cancel" ? proposer : owner, {}), context(id))).status).toBe(409);
      expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.CANCELLED);
      expect(await listingStatus(x)).toBe(LISTING_STATUS.ACTIVE);
      expect(await listingStatus(y)).toBe(LISTING_STATUS.ACTIVE);
      expect(await prisma.transaction.count({ where: { exchangeOfferId: id } })).toBe(0);
    },
  );

  it("TC-22.1.5-1 [AC-22.1.5]: hai lần chấp nhận đồng thời chỉ sinh một giao dịch và một thông báo", async () => {
    const { x, y, id } = await pair();
    const before = (await notifications()).map((item) => item.id);
    const responses = await Promise.all([1, 2].map(() => acceptOffer(request(owner, {}), context(id))));
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(await prisma.transaction.count({ where: { exchangeOfferId: id } })).toBe(1);
    expect(await listingStatus(x)).toBe(LISTING_STATUS.IN_TRANSACTION);
    expect(await listingStatus(y)).toBe(LISTING_STATUS.IN_TRANSACTION);
    expect(await notifications(before)).toHaveLength(1);
  });

  it("TC-22.1.5-2 [AC-22.1.5]: hai đề nghị cùng máy Y chấp nhận đồng thời không khóa lẻ máy thua", async () => {
    const { x, y, id } = await pair();
    const z = await listing(outsider);
    const second = await createOffer(request(proposer, { targetListingId: z, offeredListingId: y }));
    expect(second.status).toBe(201);
    const secondId = (await second.json()).data.id as string;
    const responses = await Promise.all([
      acceptOffer(request(owner, {}), context(id)), acceptOffer(request(outsider, {}), context(secondId)),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    const transactions = await prisma.transaction.findMany({ where: { exchangeOfferId: { in: [id, secondId] } }, select: { listingId: true } });
    expect(transactions).toHaveLength(1);
    expect(await listingStatus(y)).toBe(LISTING_STATUS.IN_TRANSACTION);
    const winner = transactions[0].listingId;
    expect(await listingStatus(winner)).toBe(LISTING_STATUS.IN_TRANSACTION);
    expect(await listingStatus(winner === x ? z : x)).toBe(LISTING_STATUS.ACTIVE);
    expect([await offerStatus(id), await offerStatus(secondId)].sort()).toEqual([
      EXCHANGE_OFFER_STATUS.ACCEPTED, EXCHANGE_OFFER_STATUS.REJECTED,
    ].sort());
  });

  it("TC-22.2.5-1 [AC-22.2.5]: chấp nhận và hủy đồng thời chỉ một thao tác thắng", async () => {
    const { x, y, id } = await pair();
    const responses = await Promise.all([
      acceptOffer(request(owner, {}), context(id)), cancelOffer(request(proposer, {}), context(id)),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    const accepted = (await offerStatus(id)) === EXCHANGE_OFFER_STATUS.ACCEPTED;
    expect(await prisma.transaction.count({ where: { exchangeOfferId: id } })).toBe(accepted ? 1 : 0);
    expect(await listingStatus(x)).toBe(accepted ? LISTING_STATUS.IN_TRANSACTION : LISTING_STATUS.ACTIVE);
    expect(await listingStatus(y)).toBe(accepted ? LISTING_STATUS.IN_TRANSACTION : LISTING_STATUS.ACTIVE);
  });

  it("TC-22.1.3-2 [AC-22.1.3]: mọi endpoint ghi chặn CSRF khác nguồn và giữ nguyên đề nghị", async () => {
    const { x, y, id } = await pair();
    const before = await notifications();
    for (const [handler, actor] of [[acceptOffer, owner], [rejectOffer, owner], [cancelOffer, proposer]] as const) {
      const req = request(actor, {});
      req.headers.set("origin", "https://other.example");
      expect((await handler(req, context(id))).status).toBe(403);
    }
    const req = request(proposer, { targetListingId: x, offeredListingId: y });
    req.headers.set("origin", "https://other.example");
    expect((await createOffer(req)).status).toBe(403);
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.PENDING);
    expect(await notifications()).toEqual(before);
  });


  it("TC-21.3.5-2 [AC-21.3.5]: GET đồng thời đối soát chỉ phát một thông báo mỗi bên", async () => {
    const { id } = await pair();
    await prisma.exchangeOffer.update({ where: { id }, data: { createdAt: new Date(Date.now() - EXCHANGE_PENDING_TTL_MS - 1000) } });
    const before = (await notifications()).map((item) => item.id);
    const responses = await Promise.all([
      listOffers(request(owner, undefined, "?box=received")),
      listOffers(request(proposer, undefined, "?box=sent")),
    ]);
    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.CANCELLED);
    const created = await notifications(before);
    expect(created).toHaveLength(2);
    expect(created.map((item) => item.userId).sort()).toEqual([owner, proposer].sort());
  });

  it("TC-22.2.5-2 [AC-22.2.5]: accept và reject đồng thời chỉ một thao tác thắng", async () => {
    const { x, y, id } = await pair();
    const before = (await notifications()).map((item) => item.id);
    const responses = await Promise.all([
      acceptOffer(request(owner, {}), context(id)), rejectOffer(request(owner, {}), context(id)),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    const accepted = (await offerStatus(id)) === EXCHANGE_OFFER_STATUS.ACCEPTED;
    expect(await prisma.transaction.count({ where: { exchangeOfferId: id } })).toBe(accepted ? 1 : 0);
    expect(await listingStatus(x)).toBe(accepted ? LISTING_STATUS.IN_TRANSACTION : LISTING_STATUS.ACTIVE);
    expect(await listingStatus(y)).toBe(accepted ? LISTING_STATUS.IN_TRANSACTION : LISTING_STATUS.ACTIVE);
    expect(await notifications(before)).toHaveLength(1);
  });

  it.each([
    ["trắng", "   ", 201, null],
    ["null", null, 201, null],
    ["500 ký tự", "a".repeat(500), 201, "a".repeat(500)],
    ["501 ký tự", "a".repeat(501), 400, null],
    ["sai kiểu", 123, 400, null],
  ])("TC-21.1.2-1 [AC-21.1.2]: lời nhắn %s", async (_label, message, status, expected) => {
    const x = await listing(owner);
    const y = await listing(proposer);
    const response = await createOffer(request(proposer, { targetListingId: x, offeredListingId: y, message }));
    expect(response.status).toBe(status);
    if (status === 201) expect((await response.json()).data.message).toBe(expected);
    else expect(await prisma.exchangeOffer.count({ where: { offeredListingId: y } })).toBe(0);
  });

  it("TC-21.1.3-4 [AC-21.1.3]: tài khoản bị khóa không gửi được và không tự đối soát", async () => {
    const { x, y, id } = await pair();
    await prisma.user.update({ where: { id: proposer }, data: { status: USER_STATUS.LOCKED } });
    const before = await notifications();
    try {
      expect((await createOffer(request(proposer, { targetListingId: x, offeredListingId: y }))).status).toBe(403);
      expect((await listOffers(request(proposer))).status).toBe(403);
      expect((await cancelOffer(request(proposer, {}), context(id))).status).toBe(403);
      expect(await notifications()).toEqual(before);
    } finally {
      await prisma.user.update({ where: { id: proposer }, data: { status: USER_STATUS.ACTIVE } });
    }
  });

  it("V2-01: hai bên đối soát hết hạn cùng lúc đều thành công, chỉ báo mỗi bên một lần", async () => {
    const { id } = await pair();
    const now = new Date();
    await prisma.exchangeOffer.update({ where: { id }, data: { createdAt: new Date(now.getTime() - EXCHANGE_PENDING_TTL_MS) } });
    const before = await notifications();
    const counts = await Promise.all([
      reconcileExpiredExchangeOffers(owner, now), reconcileExpiredExchangeOffers(proposer, now),
    ]);
    expect(counts.sort()).toEqual([0, 1]);
    const fresh = await notifications(before.map((item) => item.id));
    expect(fresh.filter((item) => item.type === NOTIFICATION_TYPE.EXCHANGE_OFFER_CANCELLED)).toHaveLength(2);
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.CANCELLED);
  });

  it.each(["create", "accept"] as const)("V2-02: %s chặn tài khoản đối tác đã khóa", async (action) => {
    const prepared = action === "accept" ? await pair() : null;
    const locked = action === "accept" ? proposer : owner;
    const x = prepared?.x ?? await listing(owner);
    const y = prepared?.y ?? await listing(proposer);
    await prisma.user.update({ where: { id: locked }, data: { status: USER_STATUS.LOCKED } });
    try {
      const before = await notifications();
      const response = prepared ? await acceptOffer(request(owner, {}), context(prepared.id))
        : await createOffer(request(proposer, { targetListingId: x, offeredListingId: y }));
      expect(response.status).toBe(403);
      expect(await listingStatus(x)).toBe(LISTING_STATUS.ACTIVE);
      expect(await listingStatus(y)).toBe(LISTING_STATUS.ACTIVE);
      expect(await notifications()).toEqual(before);
    } finally { await prisma.user.update({ where: { id: locked }, data: { status: USER_STATUS.ACTIVE } }); }
  });

  it("V2-02: thông báo từ chối máy đem đổi gửi tới đúng bên thứ ba", async () => {
    const { id, y } = await pair();
    const z = await listing(outsider);
    expect((await createOffer(request(proposer, { targetListingId: z, offeredListingId: y }))).status).toBe(201);
    const before = await notifications();
    expect((await acceptOffer(request(owner, {}), context(id))).status).toBe(200);
    const rejected = (await notifications(before.map((item) => item.id)))
      .filter((item) => item.type === NOTIFICATION_TYPE.EXCHANGE_OFFER_REJECTED);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].userId).toBe(outsider);
  });

  function patchRequest(userId: string | undefined, body: unknown, raw?: string, origin = "http://localhost") {
    return new NextRequest("http://localhost/api/exchange-offers/edit", {
      method: "PATCH", headers: { "Content-Type": "application/json", origin,
        ...(userId ? { cookie: `${AUTH_COOKIE_NAME}=${createSessionToken(userId)}` } : {}) },
      body: raw ?? JSON.stringify(body),
    });
  }

  it("V2-04: sửa tiền bù/lời nhắn, báo người nhận và giữ nguyên hạn, thiết bị", async () => {
    const { id, x, y } = await pair();
    const original = await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } });
    const before = await notifications();
    const response = await editOffer(patchRequest(proposer, { cashTopUp: 250_000, message: "  Hẹn gặp chiều nay  " }), context(id));
    expect(response.status).toBe(200);
    const data = (await response.json()).data;
    expect(data).toMatchObject({ id, cashTopUp: 250_000, message: "Hẹn gặp chiều nay", status: EXCHANGE_OFFER_STATUS.PENDING });
    expect(new Date(data.createdAt).getTime()).toBe(original.createdAt.getTime());
    expect(await listingStatus(x)).toBe(LISTING_STATUS.ACTIVE);
    expect(await listingStatus(y)).toBe(LISTING_STATUS.ACTIVE);
    const fresh = await notifications(before.map((item) => item.id));
    expect(fresh).toHaveLength(1);expect(fresh[0].userId).toBe(owner);
    expect(fresh[0].title).toContain("chỉnh sửa");
    const afterEdit = await notifications();
    const beforeNoop = await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } });
    expect((await editOffer(patchRequest(proposer, { cashTopUp: 250_000 }), context(id))).status).toBe(200);
    expect(await notifications()).toEqual(afterEdit);
    expect(await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } })).toEqual(beforeNoop);
    const receiverHtml = renderToStaticMarkup(createElement(ExchangesWorkspace, {
      currentUserId: owner, currentUserRole: ROLES.USER, initialOffers: [data],
    }));
    expect(receiverHtml).toContain("So sánh nhanh hai thiết bị");
    expect(receiverHtml).toContain("Đề nghị gửi tới bạn");
    expect(receiverHtml).not.toContain("Shop");
    const senderHtml = renderToStaticMarkup(createElement(ExchangesWorkspace, {
      currentUserId: proposer, currentUserRole: ROLES.USER, initialOffers: [data],
    }));
    expect(senderHtml).toContain("Chỉnh sửa đề nghị");
  });

  it("V2-04: chặn sửa sai người, thiếu phiên, khác nguồn và đề nghị đã kết thúc", async () => {
    const { id } = await pair();
    expect((await editOffer(patchRequest(undefined, { cashTopUp: 1 }), context(id))).status).toBe(401);
    expect((await editOffer(patchRequest(owner, { cashTopUp: 1 }), context(id))).status).toBe(403);
    expect((await editOffer(patchRequest(proposer, { cashTopUp: 1 }, undefined, "https://outside.example"), context(id))).status).toBe(403);
    expect((await cancelOffer(request(proposer, {}), context(id))).status).toBe(200);
    const before = await notifications();
    expect((await editOffer(patchRequest(proposer, { cashTopUp: 1 }), context(id))).status).toBe(409);
    expect(await notifications()).toEqual(before);
  });

  it.each([{ cashTopUp: -1 }, { cashTopUp: 1.5 }, { cashTopUp: 2_147_483_648 },
    { cashTopUp: "1" }, { cashTopUp: null }, { message: 123 }, { message: "x".repeat(501) }, {}, { offeredListingId: "fake" }])(
    "V2-04: chỉnh sửa từ chối dữ liệu sai %j", async (input) => {
      const { id } = await pair();const before = await notifications();
      expect((await editOffer(patchRequest(proposer, input), context(id))).status).toBe(400);
      expect(await notifications()).toEqual(before);
    });

  it("V2-04: JSON hỏng bị từ chối và lỗi thông báo hoàn tác chỉnh sửa", async () => {
    const { id } = await pair();
    expect((await editOffer(patchRequest(proposer, {}, "{"), context(id))).status).toBe(400);
    const before = await notifications();
    const spy = vi.spyOn(notificationHelpers, "createNotification").mockRejectedValueOnce(new Error("V2 rollback test"));
    try {
      expect((await editOffer(patchRequest(proposer, { cashTopUp: 987_000 }), context(id))).status).toBe(500);
      expect((await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } })).cashTopUp).toBe(100_000);
      expect(await notifications()).toEqual(before);
    } finally { spy.mockRestore(); }
  });

  it("V2-04: chỉnh sửa hết hạn bị chặn và không kéo dài hạn 7 ngày", async () => {
    const { id } = await pair();
    await prisma.exchangeOffer.update({ where: { id }, data: { createdAt: new Date(Date.now() - EXCHANGE_PENDING_TTL_MS - 1000) } });
    expect((await editOffer(patchRequest(proposer, { cashTopUp: 1 }), context(id))).status).toBe(409);
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.CANCELLED);
  });

  it("V2-04: sửa và chấp nhận cùng lúc không sửa được đề nghị đã chấp nhận", async () => {
    const { id } = await pair();
    const [accepted, edited] = await Promise.all([
      acceptOffer(request(owner, {}), context(id)), editOffer(patchRequest(proposer, { cashTopUp: 200_000 }), context(id)),
    ]);
    expect(accepted.status).toBe(200);expect([200, 409]).toContain(edited.status);
    expect(await offerStatus(id)).toBe(EXCHANGE_OFFER_STATUS.ACCEPTED);
    expect(await prisma.transaction.count({ where: { exchangeOfferId: id } })).toBe(1);
    expect((await editOffer(patchRequest(proposer, { cashTopUp: 300_000 }), context(id))).status).toBe(409);
  });

  // TV7-09: kiểm thử bổ sung trên SQLite thật, không giả lập Prisma hoặc phiên đăng nhập.
  it("TV7-09-BATCH: đối soát nhiều đề nghị chỉ chuyển các dòng còn chờ và đủ hạn", async () => {
    const expired = await Promise.all([pair(), pair(), pair()]);
    const terminal = await pair();
    const recent = await pair();
    const now = new Date();
    const awaitedTitles = new Map(await Promise.all(expired.map(async (offer) =>
      [offer.id, await listingTitle(offer.x)] as const)));
    const expiredAt = new Date(now.getTime() - EXCHANGE_PENDING_TTL_MS);
    await prisma.exchangeOffer.updateMany({ where: { id: { in: expired.map((row) => row.id) } }, data: { createdAt: expiredAt } });
    await prisma.exchangeOffer.update({ where: { id: terminal.id }, data: { createdAt: expiredAt, status: EXCHANGE_OFFER_STATUS.REJECTED } });
    const before = await notifications();
    const counts = await Promise.all([
      reconcileExpiredExchangeOffers(owner, now),
      reconcileExpiredExchangeOffers(proposer, now),
      reconcileExpiredExchangeOffers(owner, now),
    ]);
    expect(counts.reduce((sum, value) => sum + value, 0)).toBe(3);
    const fresh = await notifications(before.map((item) => item.id));
    expect(fresh).toHaveLength(6);
    for (const offer of expired) {
      expect(await offerStatus(offer.id)).toBe(EXCHANGE_OFFER_STATUS.CANCELLED);
      expect(await listingStatus(offer.x)).toBe(LISTING_STATUS.ACTIVE);
      expect(await listingStatus(offer.y)).toBe(LISTING_STATUS.ACTIVE);
      const related = fresh.filter((item) => item.message.includes(awaitedTitles.get(offer.id)!));
      expect(related.map((item) => item.userId).sort()).toEqual([owner, proposer].sort());
    }
    expect(await offerStatus(terminal.id)).toBe(EXCHANGE_OFFER_STATUS.REJECTED);
    expect(await offerStatus(recent.id)).toBe(EXCHANGE_OFFER_STATUS.PENDING);
    expect(await prisma.transaction.count({ where: { exchangeOfferId: { in: expired.map((row) => row.id) } } })).toBe(0);
  });

  it("TV7-09-LIMIT: tám lần gửi đồng thời chỉ dùng tối đa năm suất và phát năm thông báo", async () => {
    const y = await listing(proposer);
    const targets = await Promise.all(Array.from({ length: 8 }, () => listing(owner)));
    const before = await notifications();
    const responses = await Promise.all(targets.map((targetListingId) =>
      createOffer(request(proposer, { targetListingId, offeredListingId: y }))));
    expect(responses.filter((response) => response.status === 201)).toHaveLength(5);
    expect(responses.filter((response) => response.status === 409)).toHaveLength(3);
    expect(await prisma.exchangeOffer.count({ where: { offeredListingId: y, status: EXCHANGE_OFFER_STATUS.PENDING } })).toBe(5);
    const fresh = await notifications(before.map((item) => item.id));
    expect(fresh).toHaveLength(5);
    expect(fresh.every((item) => item.userId === owner && item.type === NOTIFICATION_TYPE.EXCHANGE_OFFER_RECEIVED)).toBe(true);
    expect(await listingStatus(y)).toBe(LISTING_STATUS.ACTIVE);
    expect(await prisma.transaction.count({ where: { secondaryListingId: y } })).toBe(0);
  });

  it.each(["create", "accept"] as const)("TV7-09-ROLE: %s chặn đối tác vừa chuyển sang ADMIN", async (action) => {
    const prepared = action === "accept" ? await pair() : null;
    const changedUser = prepared ? proposer : owner;
    const x = prepared?.x ?? await listing(owner);
    const y = prepared?.y ?? await listing(proposer);
    const before = await notifications();
    await prisma.user.update({ where: { id: changedUser }, data: { role: ROLES.ADMIN } });
    try {
      const response = prepared ? await acceptOffer(request(owner, {}), context(prepared.id))
        : await createOffer(request(proposer, { targetListingId: x, offeredListingId: y }));
      expect(response.status).toBe(403);
      expect((await response.json()).error.code).toBe("FORBIDDEN");
      expect(await listingStatus(x)).toBe(LISTING_STATUS.ACTIVE);
      expect(await listingStatus(y)).toBe(LISTING_STATUS.ACTIVE);
      expect(await notifications()).toEqual(before);
    } finally { await prisma.user.update({ where: { id: changedUser }, data: { role: ROLES.SELLER } }); }
  });

  it.each([
    ["", 1, 20], ["?page=0&limit=-1", 1, 20], ["?page=-2&limit=0", 1, 20],
    ["?page=0.5&limit=0.5", 1, 0], ["?page=2.9&limit=1.9", 2, 1],
    ["?page=abc&limit=abc", 1, 20], ["?page=1&limit=101", 1, 100],
  ] as const)("TV7-09-PAGE: chuẩn hóa phân trang %s theo helper hiện có", async (query, page, limit) => {
    const response = await listOffers(request(owner, undefined, query ? `${query}&box=all` : "?box=all"));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data).toMatchObject({ page, limit });
    expect(body.data.items.length).toBeLessThanOrEqual(limit);
    expect(body.data.items.every((offer: { proposerId: string; receiverId: string }) =>
      offer.proposerId === owner || offer.receiverId === owner)).toBe(true);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(JSON.stringify(body)).not.toContain("passwordHash");
  });

  it.each(["Infinity", "1000001", "1e308"])("TV7-09-PAGE-ERROR: trang vượt miền %s trả lỗi 400", async (page) => {
    const response = await listOffers(request(proposer, undefined, `?box=sent&page=${page}&limit=20`));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
  });

  it("TV7-09-ORDER: hai trang liên tiếp không trùng hoặc mất đề nghị khi trùng thời gian", async () => {
    const member = await prisma.user.create({ data: {
      email: `tv7-pagination-${randomUUID()}@example.test`, fullName: "TV7 phân trang",
      passwordHash: "fixture-not-used-for-login", role: ROLES.USER, status: USER_STATUS.ACTIVE,
    }, select: { id: true } });
    userIds.push(member.id);
    const offeredListingId = await listing(member.id);
    const ids: string[] = [];
    for (let index = 0; index < 3; index++) {
      const targetListingId = await listing(owner);
      const response = await createOffer(request(member.id, { targetListingId, offeredListingId }));
      expect(response.status).toBe(201);ids.push((await response.json()).data.id);
    }
    await prisma.exchangeOffer.updateMany({ where: { id: { in: ids } }, data: { createdAt: new Date() } });
    const pages = [];
    for (const page of [1, 2]) {
      const response = await listOffers(request(member.id, undefined, `?box=sent&page=${page}&limit=2`));
      expect(response.status).toBe(200);pages.push((await response.json()).data);
    }
    expect(pages.every((page) => page.total === 3)).toBe(true);
    const collected = pages.flatMap((page) => page.items.map((offer: { id: string }) => offer.id));
    expect(collected).toEqual(ids.sort().reverse());
    expect(new Set(collected).size).toBe(3);
  });

  // TV7-10: API PATCH thật, xác minh cả HTTP, dữ liệu và thông báo sau mỗi nhánh.
  it.each([0, 1, 2_147_483_646, 2_147_483_647])("TV7-10-CASH: chấp nhận đúng giá trị biên tiền bù %i", async (cashTopUp) => {
    const { id, x, y } = await pair();
    const original = await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } });
    const before = await notifications();
    const response = await editOffer(patchRequest(proposer, { cashTopUp }), context(id));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    expect(body.data).toMatchObject({ id, cashTopUp, message: original.message, proposerId: proposer,
      receiverId: owner, targetListingId: x, offeredListingId: y, status: EXCHANGE_OFFER_STATUS.PENDING, transaction: null });
    expect(new Date(body.data.createdAt).getTime()).toBe(original.createdAt.getTime());
    expect(JSON.stringify(body)).not.toContain("passwordHash");
    expect((await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } })).cashTopUp).toBe(cashTopUp);
    const fresh = await notifications(before.map((item) => item.id));
    expect(fresh).toHaveLength(1);
    expect(fresh[0]).toMatchObject({ userId: owner, type: NOTIFICATION_TYPE.EXCHANGE_OFFER_RECEIVED,
      link: "/exchanges", isRead: false });
    expect(await listingStatus(x)).toBe(LISTING_STATUS.ACTIVE);
    expect(await listingStatus(y)).toBe(LISTING_STATUS.ACTIVE);
  });

  it.each([
    ["trắng", "   ", null], ["null", null, null], ["500 ký tự", "a".repeat(500), "a".repeat(500)],
  ] as const)("TV7-10-MESSAGE: lời nhắn %s không ghi đè tiền bù", async (_label, message, expected) => {
    const { id } = await pair();
    // Dùng giá trị cũ khác để kiểm tra cả nhánh thực sự thay đổi và xóa lời nhắn.
    await prisma.exchangeOffer.update({ where: { id }, data: { message: "Lời nhắn cũ" } });
    const response = await editOffer(patchRequest(proposer, { message }), context(id));
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ cashTopUp: 100_000, message: expected });
    const persisted = await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } });
    expect(persisted).toMatchObject({ cashTopUp: 100_000, message: expected });
  });

  it.each([null, [], "không phải object", 123, { proposerId: "fake" }, { status: EXCHANGE_OFFER_STATUS.ACCEPTED },
    { cashTopUp: true }, { message: {} }])("TV7-10-BODY: từ chối hình dạng JSON hoặc trường không hợp lệ %j", async (body) => {
    const { id } = await pair();
    const original = await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } });
    const before = await notifications();
    const response = await editOffer(patchRequest(proposer, body), context(id));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
    expect(await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } })).toEqual(original);
    expect(await notifications()).toEqual(before);
  });

  it("TV7-10-404: ID không tồn tại trả NOT_FOUND và không làm lộ dữ liệu", async () => {
    const before = await notifications();
    const response = await editOffer(patchRequest(proposer, { cashTopUp: 0 }), context(`missing-${randomUUID()}`));
    expect(response.status).toBe(404);
    const body = await response.json();expect(body.error.code).toBe("NOT_FOUND");
    expect(body).not.toHaveProperty("data");
    expect(JSON.stringify(body)).not.toContain("passwordHash");
    expect(await notifications()).toEqual(before);
  });

  it.each(["outsider", "admin", "invalid-cookie"] as const)("TV7-10-AUTH: %s không được chỉnh đề nghị", async (actor) => {
    const { id } = await pair();
    const original = await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } });
    const before = await notifications();
    const req = patchRequest(actor === "admin" ? admin : outsider, { cashTopUp: 50 });
    if (actor === "invalid-cookie") req.cookies.set(AUTH_COOKIE_NAME, "invalid-session");
    const response = await editOffer(req, context(id));
    expect(response.status).toBe(actor === "invalid-cookie" ? 401 : 403);
    expect((await response.json()).error.code).toBe(actor === "invalid-cookie" ? "UNAUTHENTICATED" : "FORBIDDEN");
    expect(await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } })).toEqual(original);
    expect(await notifications()).toEqual(before);
  });

  it.each(["proposer", "receiver"] as const)("TV7-10-LOCKED: chặn chỉnh sửa khi %s bị khóa", async (side) => {
    const { id } = await pair();
    const original = await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } });
    const before = await notifications();const lockedId = side === "proposer" ? proposer : owner;
    await prisma.user.update({ where: { id: lockedId }, data: { status: USER_STATUS.LOCKED } });
    try {
      const response = await editOffer(patchRequest(proposer, { cashTopUp: 50 }), context(id));
      expect(response.status).toBe(403);expect((await response.json()).error.code).toBe("FORBIDDEN");
      expect(await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } })).toEqual(original);
      expect(await notifications()).toEqual(before);
    } finally { await prisma.user.update({ where: { id: lockedId }, data: { status: USER_STATUS.ACTIVE } }); }
  });

  it.each(["accept", "reject"] as const)("TV7-10-TERMINAL: không sửa sau %s", async (action) => {
    const { id } = await pair();
    const handler = action === "accept" ? acceptOffer : rejectOffer;
    expect((await handler(request(owner, {}), context(id))).status).toBe(200);
    const original = await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } });
    const before = await notifications();
    const response = await editOffer(patchRequest(proposer, { message: "Không được lưu" }), context(id));
    expect(response.status).toBe(409);expect((await response.json()).error.code).toBe("CONFLICT");
    expect(await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } })).toEqual(original);
    expect(await notifications()).toEqual(before);
  });

  it.each(["target-hidden", "offered-hidden", "target-no-exchange", "offered-new-owner", "target-new-owner"] as const)(
    "TV7-10-LISTING: không chỉnh khi điều kiện thiết bị đổi thành %s", async (scenario) => {
      const { id, x, y } = await pair();
      if (scenario === "target-hidden" || scenario === "offered-hidden") {
        await prisma.listing.update({ where: { id: scenario === "target-hidden" ? x : y }, data: { status: LISTING_STATUS.HIDDEN } });
      } else if (scenario === "target-no-exchange") {
        await prisma.listing.update({ where: { id: x }, data: { allowExchange: false } });
      } else {
        await prisma.listing.update({ where: { id: scenario === "target-new-owner" ? x : y }, data: { sellerId: outsider } });
      }
      const original = await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } });
      const before = await notifications();
      const response = await editOffer(patchRequest(proposer, { cashTopUp: 50 }), context(id));
      expect(response.status).toBe(409);expect((await response.json()).error.code).toBe("CONFLICT");
      expect(await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } })).toEqual(original);
      expect(await notifications()).toEqual(before);
      expect(await prisma.transaction.count({ where: { exchangeOfferId: id } })).toBe(0);
    },
  );

  it.each(["cancel", "reject"] as const)("TV7-10-RACE: sửa song song với %s không hồi sinh đề nghị", async (action) => {
    const { id, x, y } = await pair();
    const handler = action === "cancel" ? cancelOffer : rejectOffer;
    const actor = action === "cancel" ? proposer : owner;
    const before = await notifications();
    const [edited, closed] = await Promise.all([
      editOffer(patchRequest(proposer, { cashTopUp: 222_000 }), context(id)), handler(request(actor, {}), context(id)),
    ]);
    expect(closed.status).toBe(200);expect([200, 409]).toContain(edited.status);
    expect(await offerStatus(id)).toBe(action === "cancel" ? EXCHANGE_OFFER_STATUS.CANCELLED : EXCHANGE_OFFER_STATUS.REJECTED);
    const persisted = await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } });
    expect(persisted.cashTopUp).toBe(edited.status === 200 ? 222_000 : 100_000);
    expect(await notifications(before.map((item) => item.id))).toHaveLength(edited.status === 200 ? 2 : 1);
    expect(await listingStatus(x)).toBe(LISTING_STATUS.ACTIVE);
    expect(await listingStatus(y)).toBe(LISTING_STATUS.ACTIVE);
    expect(await prisma.transaction.count({ where: { exchangeOfferId: id } })).toBe(0);
  });

  it("TV7-10-PARTIAL: hai PATCH khác trường cùng lúc giữ cả tiền bù và lời nhắn", async () => {
    const { id } = await pair();const before = await notifications();
    const responses = await Promise.all([
      editOffer(patchRequest(proposer, { cashTopUp: 333_000 }), context(id)),
      editOffer(patchRequest(proposer, { message: "Giữ phụ kiện gốc" }), context(id)),
    ]);
    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    expect(await prisma.exchangeOffer.findUniqueOrThrow({ where: { id } })).toMatchObject({
      cashTopUp: 333_000, message: "Giữ phụ kiện gốc", status: EXCHANGE_OFFER_STATUS.PENDING,
    });
    const fresh = await notifications(before.map((item) => item.id));
    expect(fresh).toHaveLength(2);expect(fresh.every((item) => item.userId === owner)).toBe(true);
  });

  it.each([
    [1_000_000, 2_000_000, 250_000, "cao hơn máy đem đổi 1.000.000 ₫", "thấp hơn giá máy mục tiêu 750.000 ₫"],
    [2_000_000, 1_000_000, 0, "thấp hơn máy đem đổi 1.000.000 ₫", "cao hơn giá máy mục tiêu 1.000.000 ₫"],
    [1_000_000, 1_000_000, 0, "Hai máy có cùng giá niêm yết", "bằng giá niêm yết máy mục tiêu"],
  ] as const)("TV7-10-COMPARE: PATCH tiền bù cập nhật so sánh giá %i/%i/%i", async (offeredPrice, targetPrice, cashTopUp, priceText, cashText) => {
    const { id, x, y } = await pair();
    await prisma.listing.update({ where: { id: x }, data: { price: targetPrice } });
    await prisma.listing.update({ where: { id: y }, data: { price: offeredPrice } });
    const response = await editOffer(patchRequest(proposer, { cashTopUp }), context(id));
    expect(response.status).toBe(200);
    const offer = (await response.json()).data;
    const html = renderToStaticMarkup(createElement(ExchangesWorkspace, {
      currentUserId: owner, currentUserRole: ROLES.USER, initialOffers: [offer],
    }));
    expect(html).toContain(priceText);expect(html).toContain(cashText);
    expect(html).toContain("tiền bù do hai bên thỏa thuận");
  });

  it("TV7-10-COMPARE-FALLBACK: cấu hình hỏng hoặc khóa nguy hiểm không làm hỏng thẻ đề nghị", async () => {
    const { id, x, y } = await pair();
    await prisma.listing.update({ where: { id: x }, data: { specsJson: "{" } });
    await prisma.listing.update({ where: { id: y }, data: { specsJson: '{"ram":"8 GB","__proto__":"polluted","constructor":"polluted"}' } });
    const response = await editOffer(patchRequest(proposer, { message: "Xem thông số trước khi nhận" }), context(id));
    expect(response.status).toBe(200);
    const html = renderToStaticMarkup(createElement(ExchangesWorkspace, {
      currentUserId: owner, currentUserRole: ROLES.USER, initialOffers: [(await response.json()).data],
    }));
    expect(html).toContain("RAM");expect(html).toContain("8 GB");expect(html).toContain("Chưa cung cấp");
    expect(html).not.toContain("polluted");expect(html).not.toContain("__proto__");
  });

});


describe("V2: dữ liệu so sánh và hàng đợi ghi", () => {
  it("chỉ đọc thông số riêng, bỏ khóa nguy hiểm và JSON hỏng", () => {
    const specs = parseExchangeSpecs('{"constructor":"x","__proto__":{"polluted":true},"ram":"8 GB","battery":5000,"other":{}}');
    expect(Object.keys(specs)).toEqual(["ram", "battery"]);
    expect(specs.ram).toBe("8 GB");expect(specs.battery).toBe("5000");
    expect(Object.keys(parseExchangeSpecs("{"))).toEqual([]);
    expect(Object.keys(parseExchangeSpecs("[]"))).toEqual([]);
    expect(exchangeSpecLabel("constructor")).toBe("constructor");
    expect(exchangeSpecLabel("ram")).toBe("RAM");
  });
  it("một lần ghi lỗi không làm kẹt hàng đợi", async () => {
    const order: number[] = [];
    const first = runExchangeWrite(async () => { order.push(1);throw new Error("queue test"); });
    const second = runExchangeWrite(async () => { order.push(2);return 2; });
    await expect(first).rejects.toThrow("queue test");
    await expect(second).resolves.toBe(2);expect(order).toEqual([1, 2]);
  });
});
