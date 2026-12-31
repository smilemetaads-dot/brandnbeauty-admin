import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "BrandnBeauty Admin", template: "%s | BrandnBeauty Admin" },
  description: "Private BrandnBeauty business operations control center.",
  robots: { follow: false, index: false, nocache: true },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col"><div role="status" style={{background:"#164e63",color:"#fff",padding:"8px",textAlign:"center",fontSize:"13px"}}>Private Commerce QA — synthetic data only; checkout quote only, no live orders.</div>{children}</body>
    </html>
  );
}
