import type { Metadata } from "next";
import { Inter, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/app/app-shell";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const bengali = Noto_Sans_Bengali({ subsets: ["bengali"], variable: "--font-bengali" });

export const metadata: Metadata = {
  title: "CaterHub BD — Great Food. Perfect Events. The Right Caterer.",
  description:
    "Multi-vendor catering marketplace for Bangladesh. Discover verified caterers, create custom menus, receive quotations, and organize events.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${bengali.variable}`}>
      <body className="bg-cream text-charcoal antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}