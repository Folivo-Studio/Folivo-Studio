import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Folivo", template: "%s — Folivo" },
  description:
    "The most beautiful, protective, and effortless way for a creative studio to share work and manage client feedback.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "https://folivo.studio",
  ),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={plusJakartaSans.className}>{children}</body>
    </html>
  );
}
