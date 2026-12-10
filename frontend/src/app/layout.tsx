import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IdeaMachine — AI YouTube Generator for Music & Film",
  description:
    "Generate YouTube titles, descriptions, hashtags, SEO tags, thumbnails, and hooks for Music and Film topics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-neutral-950 text-neutral-200 antialiased">{children}</body>
    </html>
  );
}
