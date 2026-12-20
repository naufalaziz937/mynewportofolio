"use client";
import { MotionConfig, motion } from "framer-motion";
import { Toaster } from "sonner";
import type { ReactNode } from "react";
export function Motion({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster position="bottom-center" />
    </MotionConfig>
  );
}
export function Enter({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0.75, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
    >
      {children}
    </motion.div>
  );
}
