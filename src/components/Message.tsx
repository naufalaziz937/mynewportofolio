"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
type Values = {
  name: string;
  email?: string;
  avatar?: string;
  message: string;
  website: string;
};
export default function Message({ guest = false }: { guest?: boolean }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<Values>();
  const [result, set] = useState("");
  return (
    <form
      className="paper grid gap-4 bg-paper text-ink p-5 sm:p-8"
      onSubmit={handleSubmit(async (data) => {
        set("");
        try {
          const res = await fetch("/api/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...data,
              avatar: data.avatar || undefined,
              kind: guest ? "guest" : "contact",
            }),
          });
          if (!res.ok) {
            set((await res.json()).error);
            return;
          }
          reset();
          set(
            guest
              ? "Thanks! Your note is waiting for approval."
              : "Your message has been sent.",
          );
        } catch {
          set("Connection lost. Please try again.");
        }
      })}
    >
      <label>
        Name
        <input
          required
          autoComplete="name"
          maxLength={70}
          {...register("name")}
        />
      </label>
      {guest ? (
        <label>
          Avatar URL (optional)
          <input type="url" pattern="https://.*" {...register("avatar")} />
        </label>
      ) : (
        <label>
          Email
          <input
            required
            type="email"
            autoComplete="email"
            {...register("email")}
          />
        </label>
      )}
      <input hidden tabIndex={-1} autoComplete="off" {...register("website")} />
      <label>
        {guest ? "Public note" : "Message"}
        <textarea
          rows={4}
          required
          maxLength={guest ? 280 : 3000}
          {...register("message")}
        />
      </label>
      <motion.button
        whileTap={{ scale: 0.97 }}
        className="btn primary"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Sending…" : guest ? "Post note" : "Send message"}
      </motion.button>
      {result && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          role="status"
        >
          {result}
        </motion.p>
      )}
    </form>
  );
}
