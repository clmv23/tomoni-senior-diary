import type { Metadata } from "next";
import { Atkinson_Hyperlegible, Gaegu } from "next/font/google";
import "./globals.css";

const body = Atkinson_Hyperlegible({
  variable: "--font-body",
  weight: ["400", "700"],
  subsets: ["latin"],
});

const hand = Gaegu({
  variable: "--font-hand",
  weight: "700",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Tomoni", template: "%s | Tomoni" },
  description: "A private senior year diary and time capsule.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${hand.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
