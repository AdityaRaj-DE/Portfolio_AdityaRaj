import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import { Navbar } from "@/components/ui/Navbar";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { MotionProvider } from "@/components/ui/MotionProvider";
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
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001"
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
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="font-sans antialiased min-h-screen blueprint-grid flex flex-col">
        <MotionProvider>
          <Navbar />
          <CommandPalette />
          <div className="flex-1 pt-14">{children}</div>
        </MotionProvider>
      </body>
    </html>
  );
}
