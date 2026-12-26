import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const font = Bricolage_Grotesque({ subsets: ["latin"], axes: ["opsz"], variable: "--font" });

export const metadata: Metadata = {
  metadataBase: new URL("https://signalandstories.dev"),
  title: { default: "Signal & Stories", template: "%s | Signal & Stories" },
  description: "See which economic numbers just came out and what’s next, and learn to read them before the headlines do it for you.",
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={font.variable}>
      <body>
        {children}
        <footer className="foot">
          <p>This product uses the FRED® API but is not endorsed or certified by the Federal Reserve Bank of St. Louis.</p>
          <Link href="/check">Check a story</Link>
          <Link href="/about">About the data and privacy</Link>
        </footer>
      </body>
    </html>
  );
}
