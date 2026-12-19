import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-swiggy",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Squad Lock-In · Smart Group Dining, Budget Treats & Voice MCP",
  description:
    "Lock group tables with ₹99 UPI tokens, view verified campus portion reviews, unlock mess-skip deals, and plan treats via Voice MCP AI across Bhopal.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-white text-[#02060C]/92 flex flex-col selection:bg-[#FF5200] selection:text-white">
        {children}
      </body>
    </html>
  );
}
