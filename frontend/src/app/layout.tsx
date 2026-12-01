import type { Metadata, Viewport } from "next";
import { Amiri, Bodoni_Moda, IBM_Plex_Sans_Arabic } from "next/font/google";
import { brand } from "@/lib/brand";
import { Providers } from "./providers";
import "./globals.css";

const display = Amiri({
  variable: "--font-amiri",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  display: "swap",
});

const sans = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

/** Web stand-in for Bodoni 72 Italic (an Apple system font that can't be shipped). */
const wordmark = Bodoni_Moda({
  variable: "--font-bodoni",
  subsets: ["latin"],
  style: ["italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: brand.name, template: `%s · ${brand.name}` },
  description: brand.description,
  icons: { apple: "/icon.png" }, // the tab icon is src/app/favicon.ico (built from the logo)
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${display.variable} ${sans.variable} ${wordmark.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
