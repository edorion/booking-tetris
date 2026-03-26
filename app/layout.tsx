import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Booking Tetris",
  description: "Simple and beautiful scheduling timeline for properties"
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
