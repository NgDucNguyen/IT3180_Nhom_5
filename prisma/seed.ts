/**
 * ============================================================================
 * SEED DATA - Dữ liệu mẫu cho toàn nhóm
 * ----------------------------------------------------------------------------
 * Chạy: `npm run db:seed`  (hoặc `npm run db:reset` để xoá + tạo lại từ đầu)
 *
 * Đặc điểm:
 *  - IDEMPOTENT: dùng upsert nên chạy nhiều lần không bị nhân đôi dữ liệu.
 *  - Có đủ 5 Category, 6 Brand, 5 User (1 Admin, 4 Thành viên), 11 Listing đa dạng
 *    trạng thái (ACTIVE / PENDING / SOLD), 1 PurchaseRequest, 1 Report, 1 giao dịch
 *    hoàn tất kèm 2 đánh giá 5 sao và 1 cuộc trò chuyện mẫu.
 *
 * Tài khoản demo (mật khẩu chung: 123456):
 *  - admin@nhom5.vn  / 123456   (ADMIN - Quản trị viên)
 *  - mua@nhom5.vn    / 123456   (USER - Phạm Minh Mua - Hà Nội)
 *  - an@nhom5.vn     / 123456   (USER - Nguyễn Văn An - Hà Nội)
 *  - binh@nhom5.vn   / 123456   (USER - Trần Thị Bình - TP. Hồ Chí Minh)
 *  - chi@nhom5.vn    / 123456   (USER - Lê Minh Chi - Đà Nẵng)
 *
 * Lưu ý: Mọi tài khoản thành viên (USER) đều có đầy đủ quyền mua, đăng bán,
 * trao đổi, lưu tin, trò chuyện và đánh giá trực tiếp (không cần bước mở Shop).
 *
 * ⚠️ KHÔNG dùng mật khẩu này khi triển khai thật. Đây là dữ liệu học tập.
 *
 * Chủ sở hữu: TV2 (nội dung dữ liệu) - TV8 (có thể bổ sung kịch bản Report).
 * ============================================================================
 */

import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { ensureSqlitePragmas } from "../src/lib/prisma";
import {
  EXTRA_SEED_BRANDS,
  EXTRA_SEED_LISTINGS,
  EXTRA_SEED_USERS,
} from "./seed-catalog";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "123456";
const PLACEHOLDER_IMAGE = "/images/placeholder-device.svg";

/* ------------------------------------------------------------------------- */
/* 1. DANH MỤC                                                               */
/* ------------------------------------------------------------------------- */
const CATEGORIES = [
  {
    slug: "dien-thoai",
    name: "Điện thoại",
    description: "Điện thoại thông minh mới và đã qua sử dụng",
    icon: "smartphone",
  },
  {
    slug: "laptop",
    name: "Laptop",
    description: "Laptop văn phòng, gaming, đồ hoạ",
    icon: "laptop",
  },
  {
    slug: "may-tinh-bang",
    name: "Máy tính bảng",
    description: "Máy tính bảng và phụ kiện đi kèm",
    icon: "tablet",
  },
  {
    slug: "tai-nghe-dong-ho",
    name: "Tai nghe & Đồng hồ",
    description: "Tai nghe, loa, đồng hồ thông minh",
    icon: "headphones",
  },
  {
    slug: "linh-kien-phu-kien",
    name: "Linh kiện & Phụ kiện",
    description: "Sạc, cáp, bàn phím, chuột và linh kiện máy tính",
    icon: "cpu",
  },
];

/* ------------------------------------------------------------------------- */
/* 2. THƯƠNG HIỆU                                                            */
/* ------------------------------------------------------------------------- */
const BRANDS = [
  { slug: "apple", name: "Apple", logoUrl: null },
  { slug: "samsung", name: "Samsung", logoUrl: null },
  { slug: "dell", name: "Dell", logoUrl: null },
  { slug: "asus", name: "Asus", logoUrl: null },
  { slug: "sony", name: "Sony", logoUrl: null },
  { slug: "xiaomi", name: "Xiaomi", logoUrl: null },
  ...EXTRA_SEED_BRANDS,
];

/* ------------------------------------------------------------------------- */
/* 3. NGƯỜI DÙNG                                                             */
/* ------------------------------------------------------------------------- */
const USERS = [
  {
    email: "admin@nhom5.vn",
    fullName: "Quản trị viên",
    phone: "0900000001",
    city: "Hà Nội",
    role: "ADMIN",
  },
  {
    email: "mua@nhom5.vn",
    fullName: "Phạm Minh Mua",
    phone: "0900000005",
    city: "Hà Nội",
    role: "USER",
  },
  {
    email: "an@nhom5.vn",
    fullName: "Nguyễn Văn An",
    phone: "0900000002",
    city: "Hà Nội",
    role: "USER",
  },
  {
    email: "binh@nhom5.vn",
    fullName: "Trần Thị Bình",
    phone: "0900000003",
    city: "TP. Hồ Chí Minh",
    role: "USER",
  },
  {
    email: "chi@nhom5.vn",
    fullName: "Lê Minh Chi",
    phone: "0900000004",
    city: "Đà Nẵng",
    role: "USER",
  },
  ...EXTRA_SEED_USERS,
];

/* ------------------------------------------------------------------------- */
/* 4. TIN ĐĂNG                                                               */
/*    seller: email người bán | category/brand: slug                          */
/* ------------------------------------------------------------------------- */
interface SeedListing {
  id: string;
  seller: string;
  category: string;
  brand: string | null;
  title: string;
  description: string;
  price: number;
  condition: "NEW" | "LIKE_NEW" | "GOOD" | "FAIR";
  specs: Record<string, string>;
  images?: string[];
  allowExchange: boolean;
  exchangePreference: string | null;
  status:
    | "PENDING"
    | "ACTIVE"
    | "IN_TRANSACTION"
    | "SOLD"
    | "EXCHANGED"
    | "REJECTED"
    | "HIDDEN";
}

const LISTINGS: SeedListing[] = [
  {
    id: "lst-iphone15pm",
    seller: "an@nhom5.vn",
    category: "dien-thoai",
    brand: "apple",
    title: "iPhone 15 Pro Max 256GB - Titan tự nhiên",
    description:
      "Máy mua chính hãng VN/A tháng 12/2024, pin 98%, không trầy xước, đầy đủ hộp và cáp.",
    price: 25900000,
    condition: "LIKE_NEW",
    specs: {
      screen: "6.7 inch Super Retina XDR",
      chip: "Apple A17 Pro",
      storage: "256GB",
      battery: "98%",
    },
    images: [
      "/images/iphone-15-pro-max.jpg",
      "/images/catalog/real-iphone-01.jpg",
      "/images/catalog/real-iphone-02.jpg",
      "/images/catalog/real-iphone-03.jpg",
    ],
    allowExchange: true,
    exchangePreference: "Muốn đổi sang MacBook Air M2/M3, bù tiền hợp lý",
    status: "ACTIVE",
  },
  {
    id: "lst-s24ultra",
    seller: "binh@nhom5.vn",
    category: "dien-thoai",
    brand: "samsung",
    title: "Samsung Galaxy S24 Ultra 512GB",
    description:
      "Máy Hàn Quốc, còn bảo hành 8 tháng, kèm bút S-Pen và ốp lưng chính hãng.",
    price: 21500000,
    condition: "LIKE_NEW",
    specs: {
      screen: "6.8 inch Dynamic AMOLED 2X",
      chip: "Snapdragon 8 Gen 3",
      storage: "512GB",
      battery: "5000 mAh",
    },
    images: [
      "/images/samsung-s24-ultra.jpg",
      "/images/catalog/real-samsungPhone-01.png",
      "/images/catalog/real-samsungPhone-02.jpg",
      "/images/catalog/real-samsungPhone-03.jpg",
    ],
    allowExchange: false,
    exchangePreference: null,
    status: "ACTIVE",
  },
  {
    id: "lst-xiaomi14",
    seller: "chi@nhom5.vn",
    category: "dien-thoai",
    brand: "xiaomi",
    title: "Xiaomi 14 5G 256GB - Đen",
    description:
      "Máy trầy nhẹ viền, màn hình đẹp, pin tốt. Bán kèm sạc 90W.",
    price: 12900000,
    condition: "GOOD",
    specs: {
      screen: "6.36 inch AMOLED",
      chip: "Snapdragon 8 Gen 3",
      storage: "256GB",
      battery: "4610 mAh",
    },
    images: [
      "/images/xiaomi-14.png",
      "/images/catalog/real-androidPhone-01.jpg",
      "/images/catalog/real-androidPhone-02.jpg",
      "/images/catalog/real-androidPhone-03.jpg",
    ],
    allowExchange: true,
    exchangePreference: "Đổi sang iPhone 13/14, bù tiền thương lượng",
    status: "ACTIVE",
  },
  {
    id: "lst-mba-m3",
    seller: "an@nhom5.vn",
    category: "laptop",
    brand: "apple",
    title: 'MacBook Air M3 13" 16GB/512GB',
    description:
      "Máy mua 3/2024, còn bảo hành Apple đến 3/2026, sạc zin, pin 100%.",
    price: 28500000,
    condition: "LIKE_NEW",
    specs: {
      cpu: "Apple M3 8-core",
      ram: "16GB",
      storage: "512GB SSD",
      screen: '13.6" Liquid Retina',
    },
    images: [
      "/images/macbook-air-m3.jpg",
      "/images/catalog/studio-laptops-17-1.webp",
      "/images/catalog/real-macbook-01.webp",
      "/images/catalog/real-macbook-02.jpg",
    ],
    allowExchange: true,
    exchangePreference: "Đổi sang MacBook Pro 14 M3 Pro, mình bù tiền",
    status: "ACTIVE",
  },
  {
    id: "lst-dell-xps13",
    seller: "binh@nhom5.vn",
    category: "laptop",
    brand: "dell",
    title: "Dell XPS 13 9340 - i7/16GB/512GB",
    description:
      "Laptop mỏng nhẹ, đã dùng 1 năm, bàn phím tốt, máy không lỗi.",
    price: 24900000,
    condition: "GOOD",
    specs: {
      cpu: "Intel Core i7-1360P",
      ram: "16GB LPDDR5",
      storage: "512GB SSD",
      screen: '13.4" FHD+',
    },
    images: [
      "/images/dell-xps-13.png",
      "/images/catalog/studio-laptops-21-1.webp",
      "/images/catalog/studio-laptops-21-2.webp",
      "/images/catalog/studio-laptops-21-3.webp",
    ],
    allowExchange: false,
    exchangePreference: null,
    status: "ACTIVE",
  },
  {
    id: "lst-rog-g14",
    seller: "chi@nhom5.vn",
    category: "laptop",
    brand: "asus",
    title: "Asus ROG Zephyrus G14 RTX 4060",
    description:
      "Laptop gaming gọn nhẹ, màn 165Hz, máy còn 6 tháng bảo hành, tặng kèm balo.",
    price: 32000000,
    condition: "LIKE_NEW",
    specs: {
      cpu: "AMD Ryzen 9 8945HS",
      gpu: "NVIDIA RTX 4060 8GB",
      ram: "16GB DDR5",
      storage: "1TB SSD",
    },
    images: [
      "/images/asus-rog-zephyrus-g14.jpg",
      "/images/catalog/real-gamingLaptop-01.jpg",
      "/images/catalog/real-gamingLaptop-02.jpg",
      "/images/catalog/real-gamingLaptop-03.jpg",
    ],
    allowExchange: true,
    exchangePreference: "Đổi sang MacBook Pro để làm đồ hoạ",
    status: "ACTIVE",
  },
  {
    id: "lst-ipad-pro-m2",
    seller: "an@nhom5.vn",
    category: "may-tinh-bang",
    brand: "apple",
    title: 'iPad Pro 11" M2 256GB WiFi',
    description:
      "Máy còn bảo hành, kèm Apple Pencil 2 và case chính hãng.",
    price: 18900000,
    condition: "GOOD",
    specs: {
      screen: '11" Liquid Retina',
      chip: "Apple M2",
      storage: "256GB",
      connectivity: "WiFi",
    },
    images: [
      "/images/ipad-pro-m2.jpg",
      "/images/catalog/real-ipad-01.png",
      "/images/catalog/real-ipad-02.jpg",
      "/images/catalog/real-ipad-03.jpg",
    ],
    allowExchange: true,
    exchangePreference: "Đổi sang iPad Air 13 hoặc máy tính bảng Android cao cấp",
    status: "ACTIVE",
  },
  {
    id: "lst-tab-s9",
    seller: "binh@nhom5.vn",
    category: "may-tinh-bang",
    brand: "samsung",
    title: "Samsung Galaxy Tab S9 11 inch",
    description:
      "Máy đã dùng 8 tháng, kèm bàn phím rời và bút S-Pen. Màn hình đẹp.",
    price: 15500000,
    condition: "GOOD",
    specs: {
      screen: '11" Dynamic AMOLED 2X',
      chip: "Snapdragon 8 Gen 2",
      storage: "128GB",
      battery: "8400 mAh",
    },
    images: [
      "/images/samsung-galaxy-tab-s9.png",
      "/images/catalog/studio-tablets-23-1.webp",
      "/images/catalog/studio-tablets-23-2.webp",
      "/images/catalog/studio-tablets-23-3.webp",
    ],
    allowExchange: false,
    exchangePreference: null,
    status: "PENDING",
  },
  {
    id: "lst-sony-xm5",
    seller: "chi@nhom5.vn",
    category: "tai-nghe-dong-ho",
    brand: "sony",
    title: "Tai nghe Sony WH-1000XM5",
    description:
      "Tai nghe chống ồn tốt nhất tầm giá, còn hộp, đã vệ sinh sạch sẽ.",
    price: 6200000,
    condition: "LIKE_NEW",
    specs: {
      type: "Over-ear",
      battery: "30 giờ",
      connectivity: "Bluetooth 5.2",
      anc: "Có",
    },
    images: [
      "/images/sony-wh-1000xm5.png",
      "/images/catalog/real-headphone-01.jpg",
      "/images/catalog/real-headphone-02.jpg",
      "/images/catalog/real-headphone-03.jpg",
    ],
    allowExchange: true,
    exchangePreference: "Đổi sang AirPods Pro 2 hoặc đồng hồ thông minh",
    status: "ACTIVE",
  },
  {
    id: "lst-watch-s9",
    seller: "an@nhom5.vn",
    category: "tai-nghe-dong-ho",
    brand: "apple",
    title: "Apple Watch Series 9 45mm GPS",
    description:
      "Đồng hồ mới 99%, còn bảo hành đến 2026, dây thể thao zin.",
    price: 8900000,
    condition: "NEW",
    specs: {
      size: "45mm",
      connectivity: "GPS",
      battery: "95%",
      strap: "Sport Band",
    },
    images: [
      "/images/apple-watch-series-9.jpg",
      "/images/catalog/real-watch-01.jpg",
      "/images/catalog/real-watch-02.jpg",
      "/images/catalog/real-watch-03.jpg",
    ],
    allowExchange: false,
    exchangePreference: null,
    status: "SOLD",
  },
  {
    id: "lst-sac-anker",
    seller: "binh@nhom5.vn",
    category: "linh-kien-phu-kien",
    brand: null,
    title: "Sạc Anker 65W GaN + cáp USB-C 2m",
    description: "Bộ sạc nhanh chính hãng, dùng tốt cho laptop và điện thoại.",
    price: 450000,
    condition: "NEW",
    specs: {
      power: "65W",
      ports: "2C + 1A",
      cable: "USB-C to USB-C 2m",
    },
    images: [
      "/images/anker-65w-gan.png",
      "/images/catalog/real-accessory-01.jpg",
      "/images/catalog/real-accessory-02.jpg",
      "/images/catalog/studio-mobile-accessories-30-1.webp",
    ],
    allowExchange: false,
    exchangePreference: null,
    status: "ACTIVE",
  },
  // --- 4 tin mẫu V2 phục vụ giao dịch IN_PROGRESS / DISPUTED / HIDDEN / REJECTED ---
  {
    id: "lst-demo-intx-1",
    seller: "binh@nhom5.vn",
    category: "laptop",
    brand: "apple",
    title: "MacBook Air M2 13 inch 8GB/256GB - Đang giao dịch",
    description:
      "Máy mẫu phục vụ luồng giao dịch đang xử lý (IN_PROGRESS), pin 96%, nguyên hộp sạc zin.",
    price: 21000000,
    condition: "LIKE_NEW",
    specs: {
      cpu: "Apple M2",
      ram: "8GB",
      storage: "256GB SSD",
      screen: '13.6" Liquid Retina',
    },
    images: ["/images/macbook-air-m3.jpg"],
    allowExchange: false,
    exchangePreference: null,
    status: "IN_TRANSACTION",
  },
  {
    id: "lst-demo-disputed-1",
    seller: "chi@nhom5.vn",
    category: "dien-thoai",
    brand: "apple",
    title: "iPhone 14 Pro 128GB - Giao dịch tranh chấp mẫu",
    description:
      "Tin mẫu đang bị khóa trong giao dịch tranh chấp (DISPUTED) để demo phân xử Admin.",
    price: 16500000,
    condition: "GOOD",
    specs: {
      screen: "6.1 inch OLED",
      chip: "Apple A16 Bionic",
      storage: "128GB",
      battery: "90%",
    },
    images: ["/images/iphone-15-pro-max.jpg"],
    allowExchange: false,
    exchangePreference: null,
    status: "IN_TRANSACTION",
  },
  {
    id: "lst-demo-hidden-1",
    seller: "an@nhom5.vn",
    category: "tai-nghe-dong-ho",
    brand: "apple",
    title: "AirPods Max USB-C - Tin tạm ẩn mẫu",
    description:
      "Tin đăng đang ở trạng thái tạm ẩn (HIDDEN) để kiểm thử hiển thị và quyền riêng tư.",
    price: 10900000,
    condition: "LIKE_NEW",
    specs: {
      type: "Over-ear",
      connectivity: "Bluetooth 5.0",
      anc: "Có",
    },
    images: ["/images/sony-wh-1000xm5.png"],
    allowExchange: false,
    exchangePreference: null,
    status: "HIDDEN",
  },
  {
    id: "lst-demo-rejected-1",
    seller: "chi@nhom5.vn",
    category: "linh-kien-phu-kien",
    brand: null,
    title: "Cáp sạc nhanh 100W - Tin bị từ chối mẫu",
    description:
      "Tin mẫu ở trạng thái bị từ chối kiểm duyệt (REJECTED) để kiểm thử luồng sửa và gửi duyệt lại.",
    price: 120000,
    condition: "FAIR",
    specs: {
      power: "100W",
      cable: "USB-C 1.5m",
    },
    images: ["/images/anker-65w-gan.png"],
    allowExchange: false,
    exchangePreference: null,
    status: "REJECTED",
  },
];

/* ------------------------------------------------------------------------- */
/* MAIN                                                                      */
/* ------------------------------------------------------------------------- */
async function main() {
  console.log("🌱 Bắt đầu seed dữ liệu...");
  await ensureSqlitePragmas(prisma);

  // --- Categories ---
  const categoryIdBySlug = new Map<string, string>();
  for (const category of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
        icon: category.icon,
      },
      create: category,
    });
    categoryIdBySlug.set(category.slug, record.id);
  }
  console.log(`   ✓ ${CATEGORIES.length} danh mục`);

  // --- Brands ---
  const brandIdBySlug = new Map<string, string>();
  for (const brand of BRANDS) {
    const record = await prisma.brand.upsert({
      where: { slug: brand.slug },
      update: { name: brand.name, logoUrl: brand.logoUrl },
      create: brand,
    });
    brandIdBySlug.set(brand.slug, record.id);
  }
  console.log(`   ✓ ${BRANDS.length} thương hiệu`);

  // --- Users ---
  const passwordHash = await hash(DEMO_PASSWORD, 10);
  const userIdByEmail = new Map<string, string>();
  for (const user of USERS) {
    const record = await prisma.user.upsert({
      where: { email: user.email },
      update: {
        fullName: user.fullName,
        phone: user.phone,
        city: user.city,
        role: user.role,
        status: "ACTIVE",
      },
      create: {
        email: user.email,
        passwordHash,
        fullName: user.fullName,
        phone: user.phone,
        city: user.city,
        role: user.role,
        status: "ACTIVE",
      },
    });
    userIdByEmail.set(user.email, record.id);
  }
  console.log(`   ✓ ${USERS.length} người dùng (mật khẩu: ${DEMO_PASSWORD})`);

  // --- Listings (11 tin gốc + 100 tin mở rộng đa dạng) ---
  const allListings: Array<SeedListing & { hoursAgo?: number }> = [
    ...LISTINGS,
    ...EXTRA_SEED_LISTINGS,
  ];
  const nowMs = Date.now();
  let multiImageCount = 0;

  for (const listing of allListings) {
    const sellerId = userIdByEmail.get(listing.seller);
    const categoryId = categoryIdBySlug.get(listing.category);
    const brandId = listing.brand ? brandIdBySlug.get(listing.brand) : null;

    if (!sellerId || !categoryId) {
      throw new Error(`Seed lỗi: thiếu dữ liệu tham chiếu cho ${listing.id}`);
    }

    const images = listing.images ?? [PLACEHOLDER_IMAGE];
    if (images.length > 3) multiImageCount += 1;

    const createdAt =
      typeof listing.hoursAgo === "number"
        ? new Date(nowMs - listing.hoursAgo * 60 * 60 * 1000)
        : undefined;

    const data = {
      sellerId,
      categoryId,
      brandId: brandId ?? null,
      title: listing.title,
      description: listing.description,
      price: listing.price,
      condition: listing.condition,
      specsJson: JSON.stringify(listing.specs),
      imagesJson: JSON.stringify(images),
      allowExchange: listing.allowExchange,
      exchangePreference: listing.exchangePreference,
      status: listing.status,
    };

    await prisma.listing.upsert({
      where: { id: listing.id },
      update: data,
      create: {
        id: listing.id,
        ...data,
        ...(createdAt ? { createdAt } : {}),
      },
    });
  }
  console.log(
    `   ✓ ${allListings.length} tin đăng (${multiImageCount} sản phẩm có trên 3 hình ảnh minh họa)`,
  );

  // --- Sample PurchaseRequest, Report, Notifications & AdminAuditLog (idempotent) ---
  const adminId = userIdByEmail.get("admin@nhom5.vn");
  const buyerId = userIdByEmail.get("mua@nhom5.vn");
  const sellerAnId = userIdByEmail.get("an@nhom5.vn");
  const sellerBinhId = userIdByEmail.get("binh@nhom5.vn");
  const sellerChiId = userIdByEmail.get("chi@nhom5.vn");
  if (buyerId) {
    await prisma.purchaseRequest.upsert({
      where: { id: "pr-demo-1" },
      update: {},
      create: {
        id: "pr-demo-1",
        listingId: "lst-iphone15pm",
        buyerId,
        offeredPrice: 25_000_000,
        message: "Mình ở Hai Bà Trưng, có thể qua xem và kiểm máy trực tiếp chiều nay ạ.",
        status: "PENDING",
      },
    });
    await prisma.report.upsert({
      where: { id: "rep-demo-1" },
      update: {},
      create: {
        id: "rep-demo-1",
        reporterId: buyerId,
        listingId: "lst-xiaomi14",
        reason: "WRONG_SPECS",
        description: "Kiểm tra lại thông tin dung lượng pin và phụ kiện kèm theo.",
        status: "PENDING",
      },
    });
    await prisma.notification.upsert({
      where: { id: "notif-demo-buyer-1" },
      update: {},
      create: {
        id: "notif-demo-buyer-1",
        userId: buyerId,
        type: "LISTING_APPROVED",
        title: "Chào mừng đến với Elade",
        message: "Bạn có thể khám phá, lưu tin yêu thích, nhắn tin trực tiếp và so sánh cấu hình thiết bị điện tử.",
        link: "/listings",
        isRead: false,
      },
    });
  }
  if (sellerAnId) {
    await prisma.notification.upsert({
      where: { id: "notif-demo-seller-1" },
      update: {},
      create: {
        id: "notif-demo-seller-1",
        userId: sellerAnId,
        type: "PURCHASE_REQUEST_RECEIVED",
        title: "Có yêu cầu mua mới",
        message: "Phạm Minh Mua đã gửi đề nghị 25.000.000 đ cho tin iPhone 15 Pro Max 256GB.",
        link: "/transactions",
        isRead: false,
      },
    });
  }
  if (adminId) {
    await prisma.adminAuditLog.upsert({
      where: { id: "audit-demo-1" },
      update: {},
      create: {
        id: "audit-demo-1",
        adminId,
        action: "APPROVE_LISTING",
        targetType: "LISTING",
        targetId: "lst-iphone15pm",
        reason: "Tin đăng đầy đủ thông số kỹ thuật và hình ảnh hợp lệ.",
        metadataJson: JSON.stringify({ previousStatus: "PENDING", nextStatus: "ACTIVE" }),
      },
    });
  }

  if (buyerId && sellerAnId) {
    // Giao dịch mẫu đã hoàn tất cho Apple Watch Series 9 (trạng thái SOLD) để hiển thị đánh giá
    await prisma.transaction.upsert({
      where: { id: "tx-demo-completed-1" },
      update: { resolutionType: "MUTUAL_CONFIRMED" },
      create: {
        id: "tx-demo-completed-1",
        type: "PURCHASE",
        listingId: "lst-watch-s9",
        buyerId,
        sellerId: sellerAnId,
        buyerConfirmed: true,
        sellerConfirmed: true,
        status: "COMPLETED",
        resolutionType: "MUTUAL_CONFIRMED",
        completedAt: new Date("2026-04-10T10:30:00.000Z"),
      },
    });

    await prisma.review.upsert({
      where: { id: "rev-demo-1" },
      update: {},
      create: {
        id: "rev-demo-1",
        transactionId: "tx-demo-completed-1",
        reviewerId: buyerId,
        revieweeId: sellerAnId,
        rating: 5,
        tagsJson: JSON.stringify(["Đúng mô tả", "Giao tiếp thân thiện", "Đúng hẹn"]),
        comment: "Máy đẹp nguyên zin như mô tả, hỗ trợ kiểm tra rất nhiệt tình.",
      },
    });

    await prisma.review.upsert({
      where: { id: "rev-demo-2" },
      update: {},
      create: {
        id: "rev-demo-2",
        transactionId: "tx-demo-completed-1",
        reviewerId: sellerAnId,
        revieweeId: buyerId,
        rating: 5,
        tagsJson: JSON.stringify(["Đúng hẹn", "Đáng tin cậy"]),
        comment: "Người mua lịch sự, giao dịch nhanh gọn.",
      },
    });

    // Hội thoại duy nhất giữa Phạm Minh Mua và Nguyễn Văn An (đính kèm sản phẩm trên tin mở đầu)
    // Lưu lại ID trả về từ upsert để tránh lỗi FK nếu 2 user mẫu đã tạo hội thoại qua UI trước đó
    const demoPairKey = [buyerId, sellerAnId].sort().join(":");
    const demoConv = await prisma.conversation.upsert({
      where: { participantKey: demoPairKey },
      update: {},
      create: {
        id: "conv-demo-1",
        participantKey: demoPairKey,
        listingId: "lst-iphone15pm",
        buyerId,
        sellerId: sellerAnId,
        lastMessageAt: new Date("2026-04-12T08:15:00.000Z"),
      },
    });

    await prisma.message.upsert({
      where: { id: "msg-demo-1" },
      update: { conversationId: demoConv.id, listingId: "lst-iphone15pm" },
      create: {
        id: "msg-demo-1",
        conversationId: demoConv.id,
        senderId: buyerId,
        listingId: "lst-iphone15pm",
        content: "Chào bạn, iPhone 15 Pro Max này còn không ạ? Pin còn bao nhiêu % và còn hộp cáp zin không?",
        isRead: true,
        createdAt: new Date("2026-04-12T08:10:00.000Z"),
      },
    });

    await prisma.message.upsert({
      where: { id: "msg-demo-2" },
      update: { conversationId: demoConv.id },
      create: {
        id: "msg-demo-2",
        conversationId: demoConv.id,
        senderId: sellerAnId,
        content: "Chào bạn, máy vẫn còn nhé. Pin 98%, fullbox cáp zin chưa sửa chữa. Bạn ở khu vực nào có thể qua xem máy trực tiếp ạ.",
        isRead: false,
        createdAt: new Date("2026-04-12T08:15:00.000Z"),
      },
    });

    // Tin đã lưu mẫu (/saved) cho Phạm Minh Mua
    for (const savedListingId of ["lst-mba-m3", "lst-sony-xm5"]) {
      await prisma.cartItem.upsert({
        where: {
          userId_listingId: {
            userId: buyerId,
            listingId: savedListingId,
          },
        },
        update: {},
        create: {
          userId: buyerId,
          listingId: savedListingId,
        },
      });
    }
  }

  // --- Giao dịch mẫu V2 (IN_PROGRESS & DISPUTED) và đề nghị trao đổi PENDING ---
  if (buyerId && sellerBinhId) {
    await prisma.transaction.upsert({
      where: { id: "tx-demo-inprogress-1" },
      update: {},
      create: {
        id: "tx-demo-inprogress-1",
        type: "PURCHASE",
        listingId: "lst-demo-intx-1",
        buyerId,
        sellerId: sellerBinhId,
        buyerConfirmed: false,
        sellerConfirmed: false,
        status: "IN_PROGRESS",
      },
    });
  }

  if (buyerId && sellerChiId) {
    await prisma.transaction.upsert({
      where: { id: "tx-demo-disputed-1" },
      update: {},
      create: {
        id: "tx-demo-disputed-1",
        type: "PURCHASE",
        listingId: "lst-demo-disputed-1",
        buyerId,
        sellerId: sellerChiId,
        buyerConfirmed: false,
        sellerConfirmed: true,
        firstConfirmedAt: new Date("2026-04-13T14:00:00.000Z"),
        status: "DISPUTED",
        disputedById: buyerId,
        disputedAt: new Date("2026-04-14T09:00:00.000Z"),
        disputeReason: "Thiết bị nhận được có vết xước màn hình không ghi trong mô tả.",
      },
    });
  }

  if (sellerChiId && sellerAnId) {
    await prisma.exchangeOffer.upsert({
      where: { id: "eo-demo-1" },
      update: {},
      create: {
        id: "eo-demo-1",
        targetListingId: "lst-mba-m3",
        offeredListingId: "lst-rog-g14",
        proposerId: sellerChiId,
        receiverId: sellerAnId,
        cashTopUp: 0,
        message: "Đề nghị trao đổi ngang sang MacBook Air M3 để làm việc di động.",
        status: "PENDING",
      },
    });
  }

  const counts = {
    users: await prisma.user.count(),
    shops: await prisma.shop.count(),
    categories: await prisma.category.count(),
    brands: await prisma.brand.count(),
    listings: await prisma.listing.count(),
    exchangeOffers: await prisma.exchangeOffer.count(),
    cartItems: await prisma.cartItem.count(),
    transactions: await prisma.transaction.count(),
    conversations: await prisma.conversation.count(),
    reviews: await prisma.review.count(),
    notifications: await prisma.notification.count(),
    adminAuditLogs: await prisma.adminAuditLog.count(),
  };
  console.log("✅ Seed hoàn tất:", counts);
}

main()
  .catch((error) => {
    console.error("❌ Seed thất bại:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
