import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import { MotionProvider } from "@/components/ui/MotionProvider";
import { PondCanvas } from "@/components/pond/PondCanvas";
import { PORTFOLIO_PROFILE } from "@/content/portfolio";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans-loaded",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono-loaded",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : "https://portfolio-aditya-raj.vercel.app")
  ),
  title: PORTFOLIO_PROFILE.metaTitle,
  description: PORTFOLIO_PROFILE.metaDescription,
  openGraph: {
    title: PORTFOLIO_PROFILE.metaTitle,
    description: PORTFOLIO_PROFILE.metaDescription,
    type: "website",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: PORTFOLIO_PROFILE.metaTitle,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PORTFOLIO_PROFILE.metaTitle,
    description: PORTFOLIO_PROFILE.metaDescription,
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="font-sans antialiased min-h-screen flex flex-col">
        <MotionProvider>
          <PondCanvas />
          <div className="relative z-10 flex-1">{children}</div>
        </MotionProvider>
      </body>
    </html>
  );
}
