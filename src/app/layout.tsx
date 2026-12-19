import type { Metadata } from "next";
import { Footer, Navbar } from "@/components/layout";
import { AppSessionProvider } from "@/features/cart";
import { FloatingChatWidget } from "@/features/chat/components/FloatingChatWidget";
import { CompareBar } from "@/features/discovery/components/CompareBar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Elade | Chợ Mua Bán & Trao Đổi Thiết Bị Điện Tử",
  description:
    "Nền tảng C2C mua bán và trao đổi điện thoại, laptop, máy tính bảng, tai nghe, đồng hồ thông minh và linh kiện điện tử trực tiếp.",
};

/**
 * Root Layout — Bộ khung giao diện dùng chung cho toàn bộ ứng dụng.
 */
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col bg-background text-foreground antialiased">
        <AppSessionProvider>
          <Navbar />
          <div className="min-w-0 flex-1">{children}</div>
          <Footer />
          <FloatingChatWidget />
          <CompareBar />
        </AppSessionProvider>
      </body>
    </html>
  );
}
