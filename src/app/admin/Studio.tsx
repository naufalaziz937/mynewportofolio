"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast, Toaster } from "sonner";
import { format } from "date-fns";
import { groups, single, type Entry, type Kind } from "@/lib/content";
import { Art } from "@/components/Art";
import dynamic from "next/dynamic";
const Editor = dynamic(() => import("./Editor"), { ssr: false });
const menu = {
  dashboard: "Dashboard",
  ...groups,
  media: "Media library",
  guest: "Guestbook",
  contact: "Inbox",
  activity: "Activity log",
};
type Module = keyof typeof menu;
type Row = {
  _id: string;
  draft?: Entry;
  live?: Entry;
  message?: string;
  name?: string;
  email?: string;
  action?: string;
  target?: string;
  state?: string;
  url?: string;
  alt?: string;
  folder?: string;
  format?: string;
  bytes: number;
  createdAt: string;
};
type Result = {
  groups?: { _id: Kind; published: number; drafts: number; total: number }[];
  notes?: { _id: { kind: string; state: string }; total: number }[];
  cv?: number;
  recent?: Row[];
  rows?: Row[];
  total: number;
  error?: string;
};
export default function Studio() {
  const [module, set] = useState<Module>("dashboard"),
    [edit, open] = useState<Partial<Entry> & { kind: Kind }>(),
    [data, load] = useState<Result>(),
    [q, search] = useState(""),
    [state, filter] = useState(""),
    [sort, order] = useState("order"),
    [page, go] = useState(1),
    [rev, sync] = useState(0),
    [busy, wait] = useState(false);
  const [dirty, mark] = useState(false);
  const navigate = (m: Module) => {
    if (dirty && !confirm("Discard unsaved changes?")) return;
    mark(false);
    open(undefined);
    set(m);
    search("");
    filter("");
    go(1);
    load(undefined);
    sync((v) => v + 1);
  };
  useEffect(() => {
    function leave(e: BeforeUnloadEvent) {
      if (dirty) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [dirty]);
  useEffect(() => {
    const controller = new AbortController();
    const t = setTimeout(
      () =>
        fetch(
          "/api/admin?" +
            new URLSearchParams({ module, q, state, sort, page: String(page) }),
          { signal: controller.signal },
        )
          .then((r) => r.json())
          .then(load)
          .catch(() => {
            if (!controller.signal.aborted)
              load({ error: "Connection failed", total: 0 });
          }),
      180,
    );
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [module, q, state, sort, page, rev]);
  async function mutate(payload: FormData | Record<string, unknown>) {
    wait(true);
    try {
      const r = await fetch(
        "/api/admin",
        payload instanceof FormData
          ? { method: "PUT", body: payload }
          : {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            },
      );
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      toast.success("Saved");
      mark(false);
      open(undefined);
      sync((v) => v + 1);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed");
    } finally {
      wait(false);
    }
  }
  const isContent = module in groups,
    kind = module as Kind,
    isSingle = single.includes(kind);
  const states =
    module === "guest"
      ? ["pending", "approved", "rejected", "hidden"]
      : module === "contact"
        ? ["unread", "read"]
        : module === "media"
          ? ["jpg", "webp", "png", "mp4", "pdf"]
          : isContent
            ? ["published", "draft", "hidden"]
            : [];
  return (
    <div className="studio min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <Toaster richColors />
      <aside className="bg-blue text-white p-5 lg:sticky lg:top-0 lg:h-screen overflow-auto">
        <Link href="/" className="font-display text-3xl">
          NZWN Studio
        </Link>
        <nav className="flex gap-2 overflow-auto lg:grid py-5">
          {Object.entries(menu).map(([key, s]) => (
            <button
              key={key}
              className={
                "px-3 py-2 text-left rounded-lg whitespace-nowrap " +
                (module === key
                  ? "bg-yellow text-ink font-bold"
                  : "hover:underline")
              }
              onClick={() => navigate(key as Module)}
            >
              {s}
            </button>
          ))}
        </nav>
        <Link prefetch={false} href="/api/auth/signout" className="underline">
          Sign out
        </Link>
      </aside>
      <motion.main
        key={module + String(!!edit)}
        initial={{ opacity: 0.4 }}
        animate={{ opacity: 1 }}
        className="min-w-0 p-5 sm:p-12 max-w-6xl w-full mx-auto"
      >
        <h1 className="text-5xl mb-8">{menu[module]}</h1>
        {edit ? (
          <Editor
            entry={edit}
            save={(record) => mutate({ op: "save", record })}
            dirty={() => {
              mark(true);
            }}
            cancel={() => navigate(module)}
          />
        ) : (
          <>
            {module !== "dashboard" && !isSingle && (
              <div className="grid sm:grid-cols-3 gap-3 my-6">
                <input
                  aria-label="Search"
                  placeholder="Search"
                  value={q}
                  onChange={(e) => {
                    search(e.target.value);
                    go(1);
                  }}
                />
                <select
                  aria-label="Sort"
                  value={sort}
                  onChange={(e) => order(e.target.value)}
                >
                  {["order", "new", "old", "title"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                {!!states.length && (
                  <select
                    aria-label="Filter"
                    value={state}
                    onChange={(e) => {
                      filter(e.target.value);
                      go(1);
                    }}
                  >
                    <option value="">All</option>
                    {states.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                )}
              </div>
            )}
            {!data ? (
              <p>Loading…</p>
            ) : data.error ? (
              <p role="alert">{data.error}</p>
            ) : module === "dashboard" ? (
              <>
                <button
                  className="btn primary"
                  disabled={busy}
                  onClick={() =>
                    confirm(
                      "Publish missing starter records? Existing keys will be kept.",
                    ) && mutate({ op: "initialize" })
                  }
                >
                  Add missing starter content
                </button>
                <div className="grid sm:grid-cols-3 gap-6 my-10">
                  {(["project", "creative", "sticker"] as Kind[]).map((k) => {
                    const g = data.groups?.find((x) => x._id === k);
                    return (
                      <section key={k} className="border-t-4 py-4">
                        <h3>{groups[k]}</h3>
                        <strong className="text-5xl">{g?.total || 0}</strong>
                        <p>
                          {g?.published || 0} visible · {g?.drafts || 0} drafts
                        </p>
                      </section>
                    );
                  })}
                </div>
                <p>
                  CV downloads · {data.cv} / Unread messages ·{" "}
                  {data.notes?.find(
                    (n) => n._id.kind === "contact" && n._id.state === "unread",
                  )?.total || 0}{" "}
                  / Guestbook ·{" "}
                  {data.notes
                    ?.filter((n) => n._id.kind === "guest")
                    .reduce((a, b) => a + b.total, 0) || 0}
                </p>
                <h3 className="mt-10">Recent changes</h3>
                {data.recent?.map((r) => (
                  <p key={r._id}>
                    {r.action} · {r.target} · {format(r.createdAt, "PPp")}
                  </p>
                ))}
              </>
            ) : (
              <>
                {isContent && (!isSingle || !data.total) && (
                  <button
                    className="btn primary"
                    onClick={() => open({ kind })}
                  >
                    Add {isSingle ? "settings" : "entry"}
                  </button>
                )}
                {module === "media" && (
                  <form
                    className="grid gap-3 paper p-5 bg-white"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void mutate(new FormData(e.currentTarget));
                    }}
                  >
                    <label>
                      Choose or drop PNG, JPEG, WebP, MP4 or PDF · 4.2 MB max
                      <input
                        required
                        type="file"
                        name="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf,video/mp4"
                      />
                    </label>
                    <label>
                      Folder
                      <input name="folder" defaultValue="portfolio" required />
                    </label>
                    <label>
                      Alternative text or file description
                      <input name="alt" required />
                    </label>
                    <button className="btn primary" disabled={busy}>
                      {busy ? "Uploading…" : "Upload to Cloudinary"}
                    </button>
                  </form>
                )}
                {data.total === 0 && (
                  <p className="py-8">No matching records.</p>
                )}
                {data.rows?.map((r) => (
                  <motion.article
                    layout="position"
                    key={r._id}
                    className="py-6 border-b border-ink/30 grid gap-3"
                  >
                    <p className="text-sm">
                      {format(r.createdAt, "PPp")} ·{" "}
                      {r.state ||
                        r.folder ||
                        r.action ||
                        (r.live?.visible ? "Live" : "Hidden")}{" "}
                      {r.draft && !r.draft.published ? " / Draft" : ""}
                    </p>
                    <h3>{r.draft?.title || r.name || r.alt || r.target}</h3>
                    {r.message && (
                      <p className="whitespace-pre-wrap">{r.message}</p>
                    )}
                    {r.email && <a href={"mailto:" + r.email}>{r.email}</a>}
                    {r.url && (
                      <>
                        {r.format === "mp4" ? (
                          <video className="max-w-xs" controls src={r.url} />
                        ) : r.format !== "pdf" ? (
                          <Art name={r.url} alt={r.alt} className="w-36" />
                        ) : null}
                        <a href={r.url} target="_blank" rel="noreferrer">
                          {r.format} • {r.bytes} bytes ↗
                        </a>
                        <button
                          className="underline text-left"
                          onClick={() =>
                            navigator.clipboard
                              .writeText(r.url!)
                              .then(() => toast.success("URL copied"))
                          }
                        >
                          Copy URL
                        </button>
                      </>
                    )}
                    <div className="flex gap-4 flex-wrap">
                      {r.draft && (
                        <>
                          <button className="btn" onClick={() => open(r.draft)}>
                            Edit · {r.draft.order}
                          </button>
                          {r.live && (
                            <button
                              onClick={() =>
                                mutate({
                                  op: "unpublish",
                                  kind,
                                  slug: r.draft?.slug,
                                })
                              }
                            >
                              Withdraw
                            </button>
                          )}
                        </>
                      )}
                      {r.state &&
                        states
                          .filter((s) => s !== r.state)
                          .map((s) => (
                            <button
                              className="underline"
                              key={s}
                              onClick={() =>
                                mutate({ op: "moderate", id: r._id, state: s })
                              }
                            >
                              Set {s}
                            </button>
                          ))}
                      {module !== "activity" && !isSingle && (
                        <button
                          className="text-red-800 underline"
                          disabled={busy}
                          onClick={() =>
                            confirm("Permanently delete this record?") &&
                            mutate({
                              op: r.draft
                                ? "remove"
                                : r.url
                                  ? "deleteMedia"
                                  : "deleteMessage",
                              kind,
                              id: r._id,
                              slug: r.draft?.slug,
                            })
                          }
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </motion.article>
                ))}
                {data.total > 12 && (
                  <div className="flex gap-5 my-6">
                    <button disabled={page <= 1} onClick={() => go(page - 1)}>
                      Previous
                    </button>
                    {page} / {Math.ceil(data.total / 12)}
                    <button
                      disabled={page * 12 >= data.total}
                      onClick={() => go(page + 1)}
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </motion.main>
    </div>
  );
}
