import { hash } from "bcryptjs";
import { prisma } from "../../../../../src/lib/prisma";
import { CONDITION, LISTING_STATUS, NOTIFICATION_TYPE, ROLES, USER_STATUS } from "../../../../../src/lib/constants";

// Chỉ tác động fixture có ID riêng trong snapshot UI, không dùng dev.db/test.db.
if (!process.env.DATABASE_URL?.includes("tv5-ui-notification-")) throw new Error("Cần DB UI TV5 riêng.");
const sellerId = "tv5-notification-ui-seller";
const buyerId = "tv5-notification-ui-buyer";
const password = "Tv5Ui2026Test";
const listingIds = Array.from({ length: 8 }, (_, i) => `tv5-notification-ui-listing-${i}`);
async function main() {
  const mode = process.argv[2];
  if (mode === "setup") {
    const passwordHash = await hash(password, 10);
    for (const [id, fullName] of [[sellerId, "TV5 UI Người bán"], [buyerId, "TV5 UI Người mua"]]) {
      await prisma.user.upsert({ where: { id }, update: { passwordHash, status: USER_STATUS.ACTIVE },
        create: { id, email: `${id}@example.test`, fullName, passwordHash, role: ROLES.USER, status: USER_STATUS.ACTIVE }, select: { id: true } });
    }
    const category = await prisma.category.upsert({ where: { slug: "tv5-notification-ui" }, update: {},
      create: { name: "TV5 UI thông báo", slug: "tv5-notification-ui" }, select: { id: true } });
    for (const [i, id] of listingIds.entries()) await prisma.listing.upsert({ where: { id }, update: {},
      create: { id, sellerId, categoryId: category.id, title: `Thiết bị minh chứng TV5 ${i}`,
        description: "Thiết bị fixture phục vụ kiểm thử UI thông báo trên CSDL riêng.", price: 1000000,
        condition: CONDITION.GOOD, status: LISTING_STATUS.ACTIVE }, select: { id: true } });
  } else if (mode === "reset") {
    await prisma.purchaseRequest.deleteMany({ where: { buyerId, listingId: { in: listingIds } } });
    await prisma.notification.deleteMany({ where: { userId: { in: [sellerId, buyerId] } } });
    const types = [NOTIFICATION_TYPE.PURCHASE_REQUEST_RECEIVED, NOTIFICATION_TYPE.EXCHANGE_OFFER_RECEIVED,
      NOTIFICATION_TYPE.NEW_CHAT_MESSAGE, NOTIFICATION_TYPE.LISTING_APPROVED];
    for (let i = 0; i < 24; i++) await prisma.notification.create({ data: {
      id: `tv5-ui-notification-${String(i).padStart(2, "0")}`, userId: sellerId, type: types[i % 4],
      title: `TV5 thông báo ${String(i).padStart(2, "0")}`, message: "Minh chứng bộ lọc và phân trang V2.",
      link: "/transactions", isRead: i % 3 === 0, createdAt: new Date(Date.now() - i * 1000),
    }, select: { id: true } });
  } else if (mode === "state") {
    return { unread: await prisma.notification.count({ where: { userId: sellerId, isRead: false } }),
      total: await prisma.notification.count({ where: { userId: sellerId } }) };
  } else if (mode === "cleanup") {
    await prisma.purchaseRequest.deleteMany({ where: { buyerId, listingId: { in: listingIds } } });
    await prisma.notification.deleteMany({ where: { userId: { in: [sellerId, buyerId] } } });
    await prisma.listing.deleteMany({ where: { id: { in: listingIds } } });
    await prisma.category.deleteMany({ where: { slug: "tv5-notification-ui" } });
    await prisma.user.deleteMany({ where: { id: { in: [sellerId, buyerId] } } });
  } else throw new Error("Mode không hợp lệ.");
  return { sellerId, buyerId, sellerEmail: `${sellerId}@example.test`, buyerEmail: `${buyerId}@example.test`, password, listingIds };
}
main().then(value => process.stdout.write(JSON.stringify(value) + "\n"))
  .catch((error: unknown) => { process.stderr.write(String(error)); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
