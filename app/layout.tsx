import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font" });

export const metadata: Metadata = {
  metadataBase: new URL("https://signalandstories.dev"),
  title: { default: "Signal & Stories", template: "%s | Signal & Stories" },
  description: "Learn to read the economy’s numbers, and check the headlines against them.",
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        {children}
        <footer className="foot">
          <p>This product uses the FRED® API but is not endorsed or certified by the Federal Reserve Bank of St. Louis.</p>
          <Link href="/about">About the data and privacy</Link>
        </footer>
      </body>
    </html>
  );
}
