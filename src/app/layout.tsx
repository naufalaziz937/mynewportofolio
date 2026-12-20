import type { ReactNode } from "react";
import { Motion } from "@/components/Motion";
import "./globals.css";
export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title: { default: "NZWN — The Creative Playground", template: "%s · NZWN" },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/stickers/heart.svg" },
};
export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Motion>{children}</Motion>
      </body>
    </html>
  );
}
