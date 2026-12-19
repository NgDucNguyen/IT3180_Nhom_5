import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ẩn header X-Powered-By giảm lộ thông tin công nghệ máy chủ
  poweredByHeader: false,
  // Prisma engine + bcryptjs là native/Node-only => không bundle vào server bundle
  serverExternalPackages: ["@prisma/client", "bcryptjs"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        // Cô lập file người dùng tải lên khỏi thực thi script trực tiếp
        source: "/uploads/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "default-src 'none'; sandbox" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
