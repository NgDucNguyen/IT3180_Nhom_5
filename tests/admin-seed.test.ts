import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";

describe("TV8-05 — Kiểm chứng dữ liệu seed V2 cho phân hệ Admin", () => {
  it("seed đầy đủ 5 tài khoản demo chính với đúng vai trò ADMIN/USER", async () => {
    const users = await prisma.user.findMany({
      where: {
        email: {
          in: [
            "admin@nhom5.vn",
            "mua@nhom5.vn",
            "an@nhom5.vn",
            "binh@nhom5.vn",
            "chi@nhom5.vn",
          ],
        },
      },
      select: { email: true, role: true },
    });

    const roleByEmail = new Map(users.map((u) => [u.email, u.role]));
    expect(roleByEmail.get("admin@nhom5.vn")).toBe("ADMIN");
    expect(roleByEmail.get("mua@nhom5.vn")).toBe("USER");
    expect(roleByEmail.get("an@nhom5.vn")).toBe("USER");
    expect(roleByEmail.get("binh@nhom5.vn")).toBe("USER");
    expect(roleByEmail.get("chi@nhom5.vn")).toBe("USER");
  });

  it("seed đủ các tin đăng demo cho kiểm duyệt, ẩn và giao dịch", async () => {
    const listings = await prisma.listing.findMany({
      where: {
        id: {
          in: [
            "lst-iphone15pm",
            "lst-xiaomi14",
            "lst-demo-intx-1",
            "lst-demo-disputed-1",
            "lst-demo-hidden-1",
            "lst-demo-rejected-1",
          ],
        },
      },
      select: { id: true, status: true },
    });

    const statusById = new Map(listings.map((l) => [l.id, l.status]));
    expect(statusById.size).toBe(6);
    expect(statusById.get("lst-demo-intx-1")).toBe("IN_TRANSACTION");
    expect(statusById.get("lst-demo-disputed-1")).toBe("IN_TRANSACTION");
  });

  it("seed đúng các bản ghi nghiệp vụ demo (báo cáo, nhật ký, giao dịch, hội thoại, trao đổi)", async () => {
    const [
      purchaseReq,
      report,
      auditLog,
      txCompleted,
      txInProgress,
      txDisputed,
      conversation,
      exchangeOffer,
      notifications,
      reviews,
    ] = await Promise.all([
      prisma.purchaseRequest.findUnique({ where: { id: "pr-demo-1" } }),
      prisma.report.findUnique({ where: { id: "rep-demo-1" } }),
      prisma.adminAuditLog.findUnique({ where: { id: "audit-demo-1" } }),
      prisma.transaction.findUnique({ where: { id: "tx-demo-completed-1" } }),
      prisma.transaction.findUnique({ where: { id: "tx-demo-inprogress-1" } }),
      prisma.transaction.findUnique({ where: { id: "tx-demo-disputed-1" } }),
      prisma.conversation.findUnique({ where: { id: "conv-demo-1" } }),
      prisma.exchangeOffer.findUnique({ where: { id: "eo-demo-1" } }),
      prisma.notification.findMany({
        where: { id: { in: ["notif-demo-buyer-1", "notif-demo-seller-1"] } },
      }),
      prisma.review.findMany({
        where: { id: { in: ["rev-demo-1", "rev-demo-2"] } },
      }),
    ]);

    expect(purchaseReq).not.toBeNull();
    expect(report).not.toBeNull();
    expect(auditLog).not.toBeNull();
    expect(txCompleted).not.toBeNull();
    expect(txInProgress).not.toBeNull();
    expect(txDisputed).not.toBeNull();
    expect(conversation).not.toBeNull();
    expect(exchangeOffer).not.toBeNull();
    expect(notifications).toHaveLength(2);
    expect(reviews).toHaveLength(2);
  });
});
