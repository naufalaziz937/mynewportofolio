"use client";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  fields,
  art,
  sections,
  single,
  type Kind,
  type Entry,
} from "@/lib/content";
function Rich({
  initial,
  change,
}: {
  initial: string;
  change: (html: string) => void;
}) {
  const e = useEditor({
    extensions: [StarterKit.configure({ link: { openOnClick: false } }), Image],
    immediatelyRender: false,
    content: initial,
    onUpdate: ({ editor }) => change(editor.getHTML()),
  });
  if (!e) return <p>Loading editor…</p>;
  const tools = {
    Bold: () => e.chain().focus().toggleBold().run(),
    Heading: () => e.chain().focus().toggleHeading({ level: 2 }).run(),
    List: () => e.chain().focus().toggleBulletList().run(),
    Code: () => e.chain().focus().toggleCodeBlock().run(),
    Link: () => {
      const href = prompt("HTTPS link");
      if (href?.startsWith("https://"))
        e.chain().focus().setLink({ href }).run();
    },
    Image: () => {
      const src = prompt("HTTPS media URL");
      if (src?.startsWith("https://"))
        e.chain()
          .focus()
          .setImage({ src, alt: prompt("Describe the image") || "" })
          .run();
    },
  };
  return (
    <div className="rich">
      <div className="flex gap-2 flex-wrap">
        {Object.entries(tools).map(([name, fn]) => (
          <button
            type="button"
            key={name}
            className="underline p-1"
            onClick={fn}
          >
            {name}
          </button>
        ))}
      </div>
      <EditorContent editor={e} />
    </div>
  );
}
type Values = Record<string, string | boolean>;
export default function Editor({
  entry,
  save,
  cancel,
  dirty,
}: {
  entry: Partial<Entry> & { kind: Kind };
  save: (record: unknown) => Promise<void>;
  cancel: () => void;
  dirty: () => void;
}) {
  const k = entry.kind;
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { isSubmitting },
  } = useForm<Values>({
    defaultValues: {
      ...Object.fromEntries(
        Object.entries(entry).map(([key, v]) => [
          key,
          Array.isArray(v)
            ? v.join("\n")
            : typeof v === "number"
              ? String(v)
              : v,
        ]),
      ),
      slug: entry.slug || (single.includes(k) ? k : ""),
      visible: entry.visible ?? true,
      order: String(entry.order ?? 0),
    },
  });
  const [preview, show] = useState<Values>();
  const opts: Record<string, string[]> = {
    icon: art,
    condition: [...sections, ...art],
    ...(k === "section" ? { slug: sections } : {}),
  };
  const submit = handleSubmit(async (v) => {
    const result: Record<string, unknown> = { kind: k };
    for (const [key, val] of Object.entries(v)) {
      if (val !== "" && val != null)
        result[key] = ["order", "limit"].includes(key)
          ? Number(val)
          : key === "gallery"
            ? String(val)
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean)
            : val;
    }
    await save(result);
  });
  return (
    <form className="grid gap-5 max-w-3xl" onSubmit={submit} onChange={dirty}>
      <button
        type="button"
        className="underline justify-self-start"
        onClick={cancel}
      >
        ← Back to list
      </button>
      {[
        "title",
        "slug",
        "order",
        ...fields[k].split(" "),
        "visible",
        "published",
      ].map((key) => {
        const title =
          (
            {
              company:
                k === "education" ? "Institution" : "Company or organization",
              certificates: "Certifications and links",
              gallery: "Gallery · one HTTPS URL per line",
              link: "Destination URL",
              condition: "Discover on",
              image: "Image URL",
              visible: "Show on website",
              published: "Publish this revision on save",
              order: "Display order",
              slug: "Permanent key",
              embed: "Embed URL · YouTube privacy mode or Vimeo",
              cv: "CV PDF URL",
              related: "Related project slugs, comma separated",
            } as Record<string, string>
          )[key] || key;
        const props = register(key, {
          required: ["title", "slug", "order"].includes(key),
        });
        if (key === "body")
          return (
            <section key={key}>
              <h3>Story</h3>
              <Rich
                initial={entry.body || ""}
                change={(html) => {
                  setValue("body", html);
                  dirty();
                }}
              />
            </section>
          );
        if (
          [
            "published",
            "visible",
            "current",
            "featured",
            "enabled",
            "trail",
            "spotify",
            "githubEnabled",
          ].includes(key)
        )
          return (
            <label key={key} className="flex gap-2 items-center">
              <input type="checkbox" {...props} />
              {title}
            </label>
          );
        return (
          <label key={key}>
            <span className="capitalize">{title}</span>
            {key === "slug" && (entry.slug || single.includes(k)) ? (
              <input readOnly {...props} />
            ) : opts[key] ? (
              <select {...props}>
                <option value="">Choose</option>
                {opts[key].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            ) : [
                "summary",
                "gallery",
                "interests",
                "achievements",
                "plans",
              ].includes(key) ? (
              <textarea rows={4} {...props} />
            ) : (
              <input
                {...props}
                type={
                  ["start", "end", "date"].includes(key)
                    ? "date"
                    : ["order", "limit"].includes(key)
                      ? "number"
                      : "text"
                }
              />
            )}
          </label>
        );
      })}
      <div className="flex gap-4 flex-wrap">
        <button type="button" className="btn" onClick={() => show(getValues())}>
          Preview
        </button>
        <button disabled={isSubmitting} className="btn primary">
          Save changes
        </button>
      </div>
      {preview && (
        <dialog
          open
          className="paper fixed inset-0 z-20 m-auto w-[92%] max-w-xl bg-paper p-7 max-h-[80vh] overflow-auto"
        >
          <button type="button" className="btn" onClick={() => show(undefined)}>
            Close
          </button>
          <h2 className="text-4xl my-5">{preview.title}</h2>
          <p>{preview.summary}</p>
          <iframe
            title="Article preview"
            sandbox=""
            className="w-full h-60"
            srcDoc={
              '<meta http-equiv="Content-Security-Policy" content="default-src data: https:; script-src &apos;none&apos;">' +
              String(preview.body || "")
            }
          />
        </dialog>
      )}
    </form>
  );
}
