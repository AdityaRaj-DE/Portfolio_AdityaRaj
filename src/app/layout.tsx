import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";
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

const shurikenFont = localFont({
  src: "./fonts/the-last-shuriken.regular.ttf",
  variable: "--font-display-loaded",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : "https://portfolio-aditya-raj.vercel.app")
  ),
  title: `${PORTFOLIO_PROFILE.name} — Software Engineer`,
  description: PORTFOLIO_PROFILE.subheadline,
  openGraph: {
    title: `${PORTFOLIO_PROFILE.name} — ${PORTFOLIO_PROFILE.headline}`,
    description: PORTFOLIO_PROFILE.subheadline,
    type: "website",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: `${PORTFOLIO_PROFILE.name} — Software Engineer`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${PORTFOLIO_PROFILE.name} — ${PORTFOLIO_PROFILE.headline}`,
    description: PORTFOLIO_PROFILE.subheadline,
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
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} ${shurikenFont.variable} dark`}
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
