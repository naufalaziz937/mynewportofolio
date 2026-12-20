import type { ReactNode } from "react";
import { Motion } from "@/components/Motion";
import "./globals.css";
export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Motion>{children}</Motion>
      </body>
    </html>
  );
}
