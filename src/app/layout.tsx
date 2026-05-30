import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Food Tracker",
  description: "A mobile-first food tracking PWA scaffold",
  applicationName: "Food Tracker",
  manifest: "/manifest.json",
  icons: [
    { rel: "icon", url: "/icon-512.png" },
    { rel: "apple-touch-icon", url: "/icon-512.png" },
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#246B52",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
