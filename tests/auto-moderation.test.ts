import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createListing } from "@/features/listing/service";
import { createListingReport } from "@/features/admin/service";
import { evaluateListingContentRisk } from "@/lib/auto-moderation";
import { CONDITION, LISTING_STATUS, NOTIFICATION_TYPE, ROLES, USER_STATUS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

const suffix = randomUUID().slice(0, 8);
const createdUserIds: string[] = [];
const createdListingIds: string[] = [];
let categoryId = "";
let trustedSellerId = "";
let newSellerId = "";
const reporterIds: string[] = [];

beforeAll(async () => {
  const category = await prisma.category.create({
    data: {
      name: `Danh mục AutoMod ${suffix}`,
      slug: `automod-cat-${suffix}`,
    },
    select: { id: true },
  });
  categoryId = category.id;

  // Tạo 1 thành viên uy tín (tài khoản tạo cách đây 10 ngày + đã có tin ACTIVE)
  const trusted = await prisma.user.create({
    data: {
      email: `automod-trusted-${suffix}@example.test`,
      fullName: "Người bán uy tín AutoMod",
      passwordHash: "fixture-hash",
      role: ROLES.USER,
      status: USER_STATUS.ACTIVE,
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    },
    select: { id: true },
  });
  trustedSellerId = trusted.id;
  createdUserIds.push(trusted.id);

  // Tạo 2 tin ACTIVE mẫu trong danh mục để có mặt bằng giá trung bình (~10.000.000đ)
  for (const [idx, price] of [9_000_000, 11_000_000].entries()) {
    const seedLst = await prisma.listing.create({
      data: {
        sellerId: trustedSellerId,
        categoryId,
        title: `Thiết bị chuẩn AutoMod ${idx + 1} ${suffix}`,
        description: "Máy nguyên bản chính hãng, ngoại hình đẹp, đầy đủ phụ kiện đi kèm.",
        price,
        condition: CONDITION.LIKE_NEW,
        imagesJson: JSON.stringify(["/images/iphone-15-pro-max.jpg"]),
        status: LISTING_STATUS.ACTIVE,
      },
      select: { id: true },
    });
    createdListingIds.push(seedLst.id);
  }

  // Tạo 1 tài khoản mới tinh (vừa đăng ký, 0 lịch sử)
  const fresh = await prisma.user.create({
    data: {
      email: `automod-new-${suffix}@example.test`,
      fullName: "Tài khoản mới AutoMod",
      passwordHash: "fixture-hash",
      role: ROLES.USER,
      status: USER_STATUS.ACTIVE,
    },
    select: { id: true },
  });
  newSellerId = fresh.id;
  createdUserIds.push(fresh.id);

  // Tạo 3 người báo cáo độc lập cho bài test Lớp 2 (>= 3 báo cáo tự động tạm dừng tin)
  for (let i = 1; i <= 3; i++) {
    const rep = await prisma.user.create({
      data: {
        email: `automod-rep-${i}-${suffix}@example.test`,
        fullName: `Người báo cáo ${i}`,
        passwordHash: "fixture-hash",
        role: ROLES.USER,
        status: USER_STATUS.ACTIVE,
      },
      select: { id: true },
    });
    reporterIds.push(rep.id);
    createdUserIds.push(rep.id);
  }
});

afterAll(async () => {
  await prisma.notification.deleteMany({ where: { userId: { in: createdUserIds } } });
  await prisma.report.deleteMany({ where: { listingId: { in: createdListingIds } } });
  await prisma.listing.deleteMany({ where: { sellerId: { in: createdUserIds } } });
  await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  if (categoryId) {
    await prisma.category.delete({ where: { id: categoryId } }).catch(() => undefined);
  }
});

describe("Cơ chế kiểm duyệt tự động 2 lớp (Hybrid Auto-Moderation)", () => {
  it("Đánh giá thuần nội dung: phát hiện từ khóa lừa đảo, link ngoài và giá bất thường", () => {
    const scam = evaluateListingContentRisk({
      title: "iPhone 15 Pro Max siêu rẻ",
      description: "Ai mua vui lòng chuyển khoản trước 500k để giữ máy nhé.",
      price: 10_000_000,
      imagesJson: JSON.stringify(["/images/iphone-15-pro-max.jpg"]),
    });
    expect(scam.riskScore).toBeGreaterThanOrEqual(75);
    expect(scam.reasons.some((r) => r.includes("từ khóa rủi ro"))).toBe(true);

    const linkSpam = evaluateListingContentRisk({
      title: "Laptop văn phòng đẹp",
      description: "Xem thêm cấu hình tại https://spam.example/deal-ao ngay hôm nay nhé bạn.",
      price: 10_000_000,
      imagesJson: JSON.stringify(["/images/macbook-air-m3.jpg"]),
    });
    expect(linkSpam.riskScore).toBeGreaterThanOrEqual(75);
    expect(linkSpam.reasons.some((r) => r.includes("đường dẫn ngoài sàn"))).toBe(true);

    const lowPrice = evaluateListingContentRisk({
      title: "Điện thoại flagship chính hãng",
      description: "Máy nguyên hộp đầy đủ phụ kiện, còn bảo hành dài, test trực tiếp thoải mái.",
      price: 10_000,
      imagesJson: JSON.stringify(["/images/iphone-15-pro-max.jpg"]),
    });
    expect(lowPrice.riskScore).toBeGreaterThanOrEqual(35);
  });

  it("Lớp 1 (Happy Path): tin sạch từ thành viên uy tín được tự động duyệt ngay sang ACTIVE và gửi thông báo", async () => {
    const created = await createListing(trustedSellerId, {
      title: `iPhone 15 Pro 256GB chính hãng ${suffix}`,
      description: "Máy dùng kỹ còn 99%, pin 96%, nguyên zin chưa sửa chữa, đầy đủ hộp cáp theo máy.",
      price: 10_500_000,
      condition: CONDITION.LIKE_NEW,
      categoryId,
      brandId: null,
      specsJson: JSON.stringify({ storage: "256GB", battery: "96%" }),
      imagesJson: JSON.stringify(["/images/iphone-15-pro-max.jpg"]),
      allowExchange: true,
      exchangePreference: "Ưu tiên MacBook Air M2",
    });
    createdListingIds.push(created.id);

    expect(created.status).toBe(LISTING_STATUS.ACTIVE);
    expect(created.moderation?.decision).toBe("AUTO_APPROVED");
    expect(created.moderation?.riskScore).toBeLessThanOrEqual(29);

    const notif = await prisma.notification.findFirst({
      where: {
        userId: trustedSellerId,
        type: NOTIFICATION_TYPE.LISTING_APPROVED,
        link: `/listings/${created.id}`,
      },
      select: { title: true },
    });
    expect(notif?.title).toContain("duyệt tự động");
  });

  it("Lớp 1 (Rủi ro từ khóa / giá ảo / thiếu ảnh thật): tin bị giữ ở PENDING kèm lý do cho Admin", async () => {
    const suspicious = await createListing(trustedSellerId, {
      title: `MacBook giá sốc ${suffix}`,
      description: "Cần bán gấp, bạn nào mua chuyển khoản trước để mình giữ máy rồi giao sau.",
      price: 500_000, // < 15% giá TB 10 triệu
      condition: CONDITION.GOOD,
      categoryId,
      brandId: null,
      specsJson: null,
      imagesJson: JSON.stringify(["/images/placeholder-device.svg"]),
      allowExchange: false,
      exchangePreference: null,
    });
    createdListingIds.push(suspicious.id);

    expect(suspicious.status).toBe(LISTING_STATUS.PENDING);
    expect(suspicious.moderation?.decision).toBe("MANUAL_REVIEW");
    expect(suspicious.moderation?.riskScore).toBeGreaterThanOrEqual(75);
    expect(suspicious.moderation?.reasons.length).toBeGreaterThanOrEqual(2);
  });

  it("Lớp 1 (Tài khoản mới chưa có lịch sử): giữ ở PENDING để Admin duyệt thủ công lần đầu", async () => {
    const firstPost = await createListing(newSellerId, {
      title: `iPad Air M2 128GB đẹp keng ${suffix}`,
      description: "Máy chính hãng mua tại đại lý lớn, còn bảo hành 10 tháng, đầy đủ hộp sạc zin.",
      price: 10_000_000,
      condition: CONDITION.LIKE_NEW,
      categoryId,
      brandId: null,
      specsJson: null,
      imagesJson: JSON.stringify(["/images/ipad-pro-m2.jpg"]),
      allowExchange: false,
      exchangePreference: null,
    });
    createdListingIds.push(firstPost.id);

    expect(firstPost.status).toBe(LISTING_STATUS.PENDING);
    expect(firstPost.moderation?.decision).toBe("MANUAL_REVIEW");
    expect(
      firstPost.moderation?.reasons.some((r) => r.includes("Tài khoản mới")),
    ).toBe(true);
  });

  it("Lớp 2 (Hậu kiểm cộng đồng): tin ACTIVE nhận đủ 3 báo cáo độc lập sẽ tự chuyển về PENDING và báo chủ tin", async () => {
    const target = await prisma.listing.create({
      data: {
        sellerId: trustedSellerId,
        categoryId,
        title: `Tin bị cộng đồng báo cáo ${suffix}`,
        description: "Thiết bị đang bán công khai để kiểm thử ngưỡng tự động tạm giữ tin.",
        price: 9_800_000,
        condition: CONDITION.GOOD,
        imagesJson: JSON.stringify(["/images/dell-xps-13.png"]),
        status: LISTING_STATUS.ACTIVE,
      },
      select: { id: true },
    });
    createdListingIds.push(target.id);

    // 2 báo cáo đầu: tin vẫn ACTIVE
    const r1 = await createListingReport(reporterIds[0], {
      listingId: target.id,
      reason: "WRONG_SPECS",
      description: "Thông số chưa khớp",
    });
    expect(r1.listingAutoHeld).toBe(false);

    const r2 = await createListingReport(reporterIds[1], {
      listingId: target.id,
      reason: "FRAUD",
      description: "Nghi ngờ ảnh mạng",
    });
    expect(r2.listingAutoHeld).toBe(false);

    const midState = await prisma.listing.findUniqueOrThrow({
      where: { id: target.id },
      select: { status: true },
    });
    expect(midState.status).toBe(LISTING_STATUS.ACTIVE);

    // Báo cáo thứ 3: tự động chuyển ACTIVE -> PENDING
    const r3 = await createListingReport(reporterIds[2], {
      listingId: target.id,
      reason: "COUNTERFEIT",
      description: "Sản phẩm không đúng mô tả",
    });
    expect(r3.listingAutoHeld).toBe(true);

    const afterState = await prisma.listing.findUniqueOrThrow({
      where: { id: target.id },
      select: { status: true },
    });
    expect(afterState.status).toBe(LISTING_STATUS.PENDING);
  });

  it("Mặt bằng giá biên độ rộng: không gắn cờ oan cho danh mục linh-kien-phu-kien hoặc dải giá phân tán >= 10x", () => {
    // 1. Danh mục linh-kien-phu-kien: cáp 150.000đ hay màn hình 25.000.000đ đều hợp lệ
    const cable = evaluateListingContentRisk({
      title: "Cáp sạc nhanh USB-C Anker 100W chính hãng",
      description: "Cáp mới 100% nguyên hộp, hỗ trợ sạc nhanh PD 100W cho laptop và điện thoại.",
      price: 150_000,
      imagesJson: JSON.stringify(["/images/placeholder-cable.jpg"]),
      categorySlug: "linh-kien-phu-kien",
      categoryAvgPrice: 5_000_000,
      categorySampleCount: 10,
      categoryMinPrice: 120_000,
      categoryMaxPrice: 25_000_000,
    });
    expect(cable.riskScore).toBe(0);
    expect(cable.reasons).toHaveLength(0);

    // 2. Giá ảo < 50.000đ vẫn bị gắn cờ dù nằm trong danh mục biên độ rộng
    const fakePrice = evaluateListingContentRisk({
      title: "Cáp sạc iPhone giá tượng trưng",
      description: "Bán vui vẻ 10k, ai cần nhắn tin trực tiếp hoặc gọi điện nhé.",
      price: 10_000,
      imagesJson: JSON.stringify(["/images/placeholder-cable.jpg"]),
      categorySlug: "linh-kien-phu-kien",
      categoryAvgPrice: 5_000_000,
      categorySampleCount: 10,
    });
    expect(fakePrice.riskScore).toBeGreaterThanOrEqual(35);
    expect(fakePrice.reasons.some((r) => r.includes("dưới 50.000đ"))).toBe(true);

    // 3. Danh mục dải giá đồng nhất (VD: dien-thoai 9tr..11tr): giá lệch mạnh vẫn bị gắn cờ
    const outlierPhone = evaluateListingContentRisk({
      title: "iPhone 15 Pro Max quốc tế 256GB",
      description: "Máy nguyên bản đẹp 99%, đầy đủ hộp phụ kiện zin theo máy, pin còn cao.",
      price: 500_000,
      imagesJson: JSON.stringify(["/images/iphone-15-pro-max.jpg"]),
      categorySlug: "dien-thoai",
      categoryAvgPrice: 10_000_000,
      categorySampleCount: 5,
      categoryMinPrice: 8_000_000,
      categoryMaxPrice: 14_000_000,
    });
    expect(outlierPhone.riskScore).toBeGreaterThanOrEqual(35);
    expect(outlierPhone.reasons.some((r) => r.includes("mặt bằng danh mục"))).toBe(true);
  });

  it("V2 Lớp 1: phát hiện từ khóa/link ẩn trong exchangePreference, specsJson, ký tự ngăn cách và chặn ảnh .svg giả", () => {
    const inExchangePref = evaluateListingContentRisk({
      title: "iPad Pro M2 128GB",
      description: "Máy nguyên bản đẹp như mới, đầy đủ phụ kiện sạc cáp chính hãng theo máy.",
      price: 15_000_000,
      imagesJson: JSON.stringify(["/images/ipad-pro-m2.jpg"]),
      exchangePreference: "Đổi máy hoặc liên hệ zalo.me/0909123456 để trao đổi nhanh",
    });
    expect(inExchangePref.riskScore).toBeGreaterThanOrEqual(75);
    expect(inExchangePref.reasons.some((r) => r.includes("đường dẫn ngoài sàn"))).toBe(true);

    const inSpecs = evaluateListingContentRisk({
      title: "Samsung Galaxy S24 Ultra",
      description: "Máy chính hãng còn bảo hành dài, chưa từng sửa chữa, kiểm tra thoải mái.",
      price: 20_000_000,
      imagesJson: JSON.stringify(["/images/samsung-s24-ultra.jpg"]),
      specsJson: JSON.stringify({ note: "chuyển khoản trước 500k giữ máy" }),
    });
    expect(inSpecs.riskScore).toBeGreaterThanOrEqual(75);
    expect(inSpecs.reasons.some((r) => r.includes("từ khóa rủi ro"))).toBe(true);

    const obfuscated = evaluateListingContentRisk({
      title: "Tai nghe Sony chính hãng",
      description: "Máy zin đẹp, ai mua vui lòng c.ọ.c  trước để mình giữ đơn giúp nhé.",
      price: 5_000_000,
      imagesJson: JSON.stringify(["/images/sony-wh-1000xm5.png"]),
    });
    expect(obfuscated.riskScore).toBeGreaterThanOrEqual(75);
    expect(obfuscated.reasons.some((r) => r.includes("từ khóa rủi ro"))).toBe(true);

    const fakeSvgImage = evaluateListingContentRisk({
      title: "Laptop văn phòng đẹp",
      description: "Máy nguyên bản chính hãng, ngoại hình đẹp, đầy đủ sạc zin và bảo hành dài.",
      price: 10_000_000,
      imagesJson: JSON.stringify(["/images/elade-logo.svg", "/images/../evil.jpg"]),
    });
    expect(fakeSvgImage.riskScore).toBeGreaterThanOrEqual(30);
    expect(fakeSvgImage.reasons.some((r) => r.includes("hình ảnh thật"))).toBe(true);
  });

  it("V2 Lớp 1: tài khoản cũ hơn 2 giờ nhưng 0 lịch sử uy tín vẫn bắt buộc duyệt thủ công lần đầu", async () => {
    const agedFresh = await prisma.user.create({
      data: {
        email: `automod-aged-${suffix}@example.test`,
        fullName: "Tài khoản chờ quá 2 giờ",
        passwordHash: "fixture-hash",
        role: ROLES.USER,
        status: USER_STATUS.ACTIVE,
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      },
      select: { id: true },
    });
    createdUserIds.push(agedFresh.id);

    const firstPost = await createListing(agedFresh.id, {
      title: `MacBook Pro M2 đẹp ${suffix}`,
      description: "Máy chính hãng còn bảo hành dài, pin tốt, đầy đủ hộp sạc zin theo máy.",
      price: 10_000_000,
      condition: CONDITION.LIKE_NEW,
      categoryId,
      brandId: null,
      specsJson: null,
      imagesJson: JSON.stringify(["/images/macbook-air-m3.jpg"]),
      allowExchange: false,
      exchangePreference: null,
    });
    createdListingIds.push(firstPost.id);

    expect(firstPost.status).toBe(LISTING_STATUS.PENDING);
    expect(firstPost.moderation?.decision).toBe("MANUAL_REVIEW");
    expect(
      firstPost.moderation?.reasons.some((r) => r.includes("Tài khoản mới")),
    ).toBe(true);
  });
});
