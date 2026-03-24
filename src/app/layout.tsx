import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import LocaleHydrator from "@/components/LocaleHydrator";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "LK Housing",
  description: "Boarding house management dashboard",
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans`}>
        <LocaleHydrator />
        {children}
      </body>
    </html>
  );
}
