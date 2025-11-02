import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Genesis2Meet",
  description: "Coordinate your team's availability",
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
