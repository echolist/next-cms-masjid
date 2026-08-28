"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import { useCallback, useEffect, useRef } from "react";

// PRD-02 §12 — allowed paste MIME types
const ALLOWED_IMAGE_MIME = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // mirror backend limit

const BTN = "rounded border px-2 py-0.5 text-xs hover:bg-neutral-100 disabled:opacity-30";

/** WYSIWYG editor (TipTap) — bold/italic/underline/strike/headings/lists/quote/link/align/code + image paste→Base64. */
export default function RichTextEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
      Image,
      Link.configure({ openOnClick: false, HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" } }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: value || "<p></p>",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "article-content min-h-[220px] rounded border p-3 focus:outline-none focus:ring-1 focus:ring-emerald-600 bg-white",
      },
      handlePaste: (_view, event) => {
        // PRD-02 §11 — clipboard image → Base64 <img>
        const items = Array.from(event.clipboardData?.items ?? []);
        const imgItem = items.find((i) => i.type.startsWith("image/"));
        if (!imgItem) return false; // normal text paste

        if (!ALLOWED_IMAGE_MIME.includes(imgItem.type)) {
          alert(`Tipe ${imgItem.type} tidak didukung (png/jpeg/webp/gif saja)`);
          return true;
        }
        const file = imgItem.getAsFile();
        if (!file) return false;
        if (file.size > MAX_IMAGE_BYTES) {
          alert(`Gambar ${(file.size / 1048576).toFixed(1)} MB melebihi batas 2 MB`);
          return true;
        }

        const reader = new FileReader();
        reader.onload = () => {
          const url = reader.result as string;
          editorRef.current?.chain().focus().setImage({ src: url }).run();
        };
        reader.readAsDataURL(file);
        return true;
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  // keep a ref for the paste handler closure
  const editorRef = useRef(editor);
  editorRef.current = editor;

  useEffect(() => {
    // sync external value resets (e.g. form clear after submit)
    if (editor && value === "" && editor.getHTML() !== "<p></p>") {
      editor.commands.setContent("<p></p>");
    }
  }, [value, editor]);

  const setLink = useCallback(() => {
    const prev = editor?.getAttributes("link").href as string | undefined;
    const url = window.prompt("URL:", prev ?? "https://");
    if (url === null) return;
    if (url === "") {
      editor?.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor?.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }, [editor]);

  if (!editor) return <div className="min-h-[220px] animate-pulse rounded border bg-neutral-50" />;

  return (
    <div className="space-y-1">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-1" role="toolbar" aria-label="Format artikel">
        <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} disabled={!editor.can().toggleBold()} className={BTN}><strong>B</strong></button>
        <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} disabled={!editor.can().toggleItalic()} className={BTN}><em>I</em></button>
        <button type="button" onClick={() => editor.chain().focus().toggleUnderline().run()} className={BTN}><u>U</u></button>
        <button type="button" onClick={() => editor.chain().focus().toggleStrike().run()} className={BTN}><s>S</s></button>
        <span className="mx-1 opacity-30">|</span>
        {[1, 2, 3].map((lvl) => (
          <button key={lvl} type="button" onClick={() => editor.chain().focus().toggleHeading({ level: lvl as 1 | 2 | 3 }).run()} className={`${BTN} ${editor.isActive("heading", { level: lvl }) ? "bg-neutral-200" : ""}`}>H{lvl}</button>
        ))}
        <button type="button" onClick={() => editor.chain().focus().setParagraph().run()} className={BTN}>¶</button>
        <span className="mx-1 opacity-30">|</span>
        <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()} className={BTN}>• List</button>
        <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={BTN}>1. List</button>
        <button type="button" onClick={() => editor.chain().focus().toggleBlockquote().run()} className={BTN}>❝</button>
        <button type="button" onClick={() => editor.chain().focus().toggleCodeBlock().run()} className={BTN}>{"</>"}</button>
        <span className="mx-1 opacity-30">|</span>
        <button type="button" onClick={setLink} className={`${BTN} ${editor.isActive("link") ? "bg-neutral-200" : ""}`}>🔗</button>
        <button type="button" onClick={() => editor.chain().focus().setTextAlign("left").run()} className={BTN}>⇤</button>
        <button type="button" onClick={() => editor.chain().focus().setTextAlign("center").run()} className={BTN}>≡</button>
        <button type="button" onClick={() => editor.chain().focus().setTextAlign("right").run()} className={BTN}>⇥</button>
        <span className="mx-1 opacity-30">|</span>
        <button type="button" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} className={BTN}>↶</button>
        <button type="button" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} className={BTN}>↷</button>
      </div>
      <p className="text-xs opacity-50">Paste gambar langsung ke editor (png/jpeg/webp/gif, maks 2 MB → tersimpan Base64).</p>
      <EditorContent editor={editor} />
    </div>
  );
}
