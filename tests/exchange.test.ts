import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import * as notificationHelpers from "@/lib/notifications";
import { AUTH_COOKIE_NAME, createSessionToken } from "@/lib/auth";
import { POST as createOffer, GET as listOffers } from "@/app/api/exchange-offers/route";
import { POST as acceptOffer } from "@/app/api/exchange-offers/[id]/accept/route";
import { POST as rejectOffer } from "@/app/api/exchange-offers/[id]/reject/route";
import { POST as cancelOffer } from "@/app/api/exchange-offers/[id]/cancel/route";
import { listExchangeOffers, listExchangeTargets } from "@/features/exchange/service";
import { ExchangesWorkspace } from "@/features/exchange/components/ExchangesWorkspace";
import { ExchangeOfferModal } from "@/features/exchange/components/ExchangeOfferModal";
import {
  LISTING_STATUS,
  LISTING_STATUS_VALUES,
  EXCHANGE_OFFER_STATUS, PURCHASE_REQUEST_STATUS, TRANSACTION_TYPE,
  TRANSACTION_STATUS, CONDITION, ROLES, USER_STATUS, NOTIFICATION_TYPE,
} from "@/lib/constants";
import {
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
      data: { sellerId, categoryId, title: "Thiết bị fixture TV7", description: "Kiểm thử trao đổi",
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
    const competitors: { id: string; proposerId: string }[] = [];
    for (const [targetListingId, offeredListingId, proposerId, receiverId] of [
      [x, z, outsider, owner], [y, z, outsider, proposer],
      [z, x, owner, outsider], [z, y, proposer, outsider],
    ]) {
      competitors.push(await prisma.exchangeOffer.create({
        data: { targetListingId, offeredListingId, proposerId, receiverId,
          status: EXCHANGE_OFFER_STATUS.PENDING },
        select: { id: true, proposerId: true },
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
      const matching = created.filter((item) => item.message.includes(competitor.id));
      expect(matching).toHaveLength(1);
      expect(matching[0]).toMatchObject({ userId: competitor.proposerId,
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
      const matching = created.filter((item) => item.message.includes(purchase.id));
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

});
