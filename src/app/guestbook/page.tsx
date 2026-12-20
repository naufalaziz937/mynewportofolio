import Link from "next/link";
import { Note, connect } from "@/lib/db";
import { Art } from "@/components/Art";
import Message from "@/components/Message";
import { format } from "date-fns";
export const metadata = { title: "Guestbook" };
export default async function Guestbook({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const page = Math.min(
    10000,
    Math.max(1, parseInt((await searchParams).page || "1") || 1),
  );
  const notes = process.env.MONGODB_URI
    ? await connect().then(() =>
        Note.find({ kind: "guest", state: "approved" })
          .sort({ createdAt: -1 })
          .skip((page - 1) * 8)
          .limit(9)
          .lean(),
      )
    : [];
  return (
    <main className="bg-lilac min-h-screen py-12">
      <div className="wrap">
        <Link className="btn" href="/">
          ← Home
        </Link>
        <h1 className="my-12">Guestbook</h1>
        <div className="grid md:grid-cols-[minmax(300px,390px)_1fr] items-start gap-10">
          <Message guest />
          <section className="grid xl:grid-cols-2 gap-8">
            {!notes.length && (
              <p className="font-note text-4xl">No notes on this page yet.</p>
            )}
            {notes.slice(0, 8).map((n, i) => (
              <article
                className={
                  "paper p-6 " +
                  ["bg-yellow rotate-2", "bg-paper -rotate-2", "bg-pink"][i % 3]
                }
                key={String(n._id)}
              >
                <p className="font-note text-3xl whitespace-pre-wrap">
                  {n.message}
                </p>
                <footer className="mt-6 flex items-center gap-2">
                  {n.avatar && (
                    <Art
                      name={n.avatar}
                      className="size-10 object-cover rounded-full"
                    />
                  )}
                  {n.name} · {format(n.createdAt, "PP")}
                </footer>
              </article>
            ))}
            {page > 1 && (
              <Link className="btn" href={"?page=" + (page - 1)}>
                Newer notes
              </Link>
            )}
            {notes.length > 8 && (
              <Link className="btn" href={"?page=" + (page + 1)}>
                Older notes
              </Link>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
