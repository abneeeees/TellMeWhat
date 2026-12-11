import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TellMeWhat? — AI Content Package Generator",
  description:
    "Generate titles, descriptions, hashtags, SEO tags, thumbnail directions, and hooks for Music and Film content.",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "32x32" },
    ],
  },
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
