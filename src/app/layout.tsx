import type { Metadata, Viewport } from "next";
import { Instrument_Sans } from "next/font/google";
import "./globals.css";

const sans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Food Tracker",
  description: "Log meals by photo and track your daily carbs, protein and fats",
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
    <html lang="en" className={sans.variable}>
      <body>{children}</body>
    </html>
  );
}
