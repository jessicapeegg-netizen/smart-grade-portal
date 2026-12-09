import type { Metadata } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import "./globals.css";

const notoThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-thai",
});

export const metadata: Metadata = {
  title: "Smart Grade Portal | ระบบกลางตรวจสอบผลการเรียน",
  description: "ระบบกลางสำหรับตรวจสอบคะแนน เวลาเรียน งานค้าง และเกรดจาก Google Sheets",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={notoThai.variable}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
