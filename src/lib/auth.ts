import { getServerSession, type NextAuthOptions } from "next-auth";
import Google from "next-auth/providers/google";
export function authorized(email?: string | null) {
  return (
    !!process.env.AUTH_SECRET &&
    !!email &&
    email.toLowerCase() === process.env.ADMIN_EMAIL?.trim().toLowerCase()
  );
}
export const options: NextAuthOptions = {
  secret: process.env.AUTH_SECRET,
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID || "",
      clientSecret: process.env.AUTH_GOOGLE_SECRET || "",
    }),
  ],
  session: { strategy: "jwt", maxAge: 14400 },
  callbacks: {
    async signIn({ account, profile }) {
      return (
        account?.provider === "google" &&
        !!profile &&
        "email_verified" in profile &&
        profile.email_verified === true &&
        authorized(profile.email)
      );
    },
  },
};
export async function admin() {
  if (!process.env.AUTH_SECRET) return false;
  return authorized((await getServerSession(options))?.user?.email);
}
export function sameSite(req: Request) {
  return (
    req.headers.get("origin") ===
    new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").origin
  );
}
