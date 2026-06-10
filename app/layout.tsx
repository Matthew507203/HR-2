import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "同行业招聘情报看板",
  description: "面向招聘团队的同行业公司招聘情报实时查询网页。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
