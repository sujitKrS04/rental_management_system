import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "RMS — Rental Management System",
    template: "%s | RMS",
  },
  description:
    "A modern rental management platform for property managers and tenants.",
  keywords: ["rental management", "property management", "tenants", "leases"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head />
      <body className="font-sans antialiased bg-background text-foreground min-h-dvh">
        {children}
      </body>
    </html>
  );
}
