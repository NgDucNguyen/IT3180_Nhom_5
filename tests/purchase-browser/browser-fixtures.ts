import { hash } from "bcryptjs";
import { prisma } from "../../src/lib/prisma";
import { CONDITION, LISTING_STATUS, NOTIFICATION_TYPE, ROLES, USER_STATUS } from "../../src/lib/constants";

// Chỉ cho phép chạy trên snapshot E2E riêng, tuyệt đối không dọn dữ liệu dev.db.
if (!process.env.DATABASE_URL?.includes("tv5-ui-")) throw new Error("Cần DATABASE_URL của snapshot tv5-ui- riêng.");
const buyerId = "tv5-browser-buyer";
const sellerId = "tv5-browser-seller";
const listingIds = Array.from({ length: 8 }, (_, index) => `tv5-browser-listing-${index}`);
const password = "Tv5Test123";
async function main() {
  const mode = process.argv[2];
  if (mode === "setup") {
    const passwordHash = await hash(password, 10);
    for (const [id, name] of [[buyerId, "TV5 Browser Buyer"], [sellerId, "TV5 Browser Seller"]]) {
      await prisma.user.upsert({ where: { id }, update: { passwordHash, role: ROLES.USER, status: USER_STATUS.ACTIVE },
        create: { id, email: `${id}@example.test`, fullName: name, passwordHash, role: ROLES.USER, status: USER_STATUS.ACTIVE }, select: { id: true } });
    }
    const category = await prisma.category.upsert({ where: { slug: "tv5-browser-fixture" }, update: {},
      create: { name: "TV5 Browser Fixture", slug: "tv5-browser-fixture" }, select: { id: true } });
    for (const [index, id] of listingIds.entries()) {
      await prisma.listing.upsert({ where: { id }, update: { status: LISTING_STATUS.ACTIVE }, create: {
        id, sellerId, categoryId: category.id, title: `TV5 Browser Device ${index}`,
        description: "Thiết bị fixture riêng phục vụ kiểm thử giao diện TV5, không phải dữ liệu người dùng.",
        price: 8_500_000, condition: CONDITION.GOOD, status: LISTING_STATUS.ACTIVE,
        imagesJson: JSON.stringify(["/images/placeholder-device.svg"]),
      }, select: { id: true } });
    }
  } else if (mode === "reset") {
    await prisma.transaction.deleteMany({ where: { listingId: { in: listingIds } } });
    await prisma.purchaseRequest.deleteMany({ where: { listingId: { in: listingIds } } });
    await prisma.notification.deleteMany({ where: { userId: { in: [buyerId, sellerId] } } });
    await prisma.listing.updateMany({ where: { id: { in: listingIds } }, data: { status: LISTING_STATUS.ACTIVE } });
  } else if (mode === "notify") {
    await prisma.notification.create({ data: { id: "tv5-browser-notification", userId: buyerId,
      type: NOTIFICATION_TYPE.PURCHASE_REQUEST_ACCEPTED, title: "TV5 UI thông báo mới",
      message: "Thông báo fixture riêng của người mua TV5.", link: "/transactions" }, select: { id: true } });
  } else if (mode === "state") {
    const requests = await prisma.purchaseRequest.findMany({ where: { buyerId }, select: { id: true, listingId: true, status: true } });
    const notifications = await prisma.notification.findMany({ where: { userId: { in: [buyerId, sellerId] } }, select: { id: true, userId: true, isRead: true } });
    return { requests, notifications };
  } else { throw new Error("Mode fixture không hợp lệ."); }
  return { buyerId, sellerId, listingIds, email: `${buyerId}@example.test`, password };
}
main().then((result) => process.stdout.write(JSON.stringify(result) + "\n"))
  .catch((error: unknown) => { process.stderr.write(String(error) + "\n"); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
