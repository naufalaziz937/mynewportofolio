import Link from "next/link";
import { admin } from "@/lib/auth";
import Studio from "./Studio";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "NZWN Studio",
  robots: { index: false, follow: false },
};
export default async function Admin() {
  if (!(await admin()))
    return (
      <main className="grid place-items-center min-h-screen bg-blue p-4">
        <div className="paper bg-paper p-9 max-w-md">
          <h1 className="text-5xl">NZWN Studio</h1>
          <p className="my-6">Private workspace for portfolio edits.</p>
          {process.env.AUTH_GOOGLE_ID && process.env.AUTH_SECRET ? (
            <Link
              prefetch={false}
              className="btn primary"
              href="/api/auth/signin?callbackUrl=/admin"
            >
              Sign in with Google
            </Link>
          ) : (
            <p>Administrator sign-in is not configured.</p>
          )}
        </div>
      </main>
    );
  return <Studio />;
}
