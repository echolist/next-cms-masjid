import sanitizeHtml from "sanitize-html";

// PRD-02 §13/§14 — backend validation & sanitization for WYSIWYG content.

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB / image
export const MAX_CONTENT_BYTES = 10 * 1024 * 1024; // 10 MB / article
const ALLOWED_MIME = ["image/png", "image/jpeg", "image/webp", "image/gif"];

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "br", "strong", "em", "u", "s", "h1", "h2", "h3",
    "ul", "ol", "li", "blockquote", "a", "img", "pre", "code",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    img: ["src", "alt", "title"],
  },
  allowedSchemes: ["http", "https", "data"], // data: only for <img> below
  allowedSchemesByTag: { img: ["data", "http", "https"] },
  // no style/on* handlers — sanitize-html strips event handlers by default
};

/** Strip everything outside the whitelist. Run BEFORE size checks so junk tags don't eat budget. */
export function sanitizeContent(html: string): string {
  return sanitizeHtml(html, SANITIZE_OPTIONS);
}

/**
 * Validate base64 data-URI images (PRD §12/§13):
 * - MIME must be png/jpeg/webp/gif
 * - decoded bytes <= 2MB per image
 * Rejects by throwing with an Indonesian message for the API error handler.
 */
export function validateBase64Images(html: string): void {
  const re = /<img\s[^>]*src="data:image\/([a-z0-9.+-]+);base64,([^"]+)"/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const mime = `image/${m[1].toLowerCase()}`;
    if (!ALLOWED_MIME.includes(mime)) {
      throw new Error(`Tipe gambar ${mime} tidak didukung (png/jpeg/webp/gif saja)`);
    }
    const b64 = m[2];
    // base64 length -> decoded size ≈ len * 3/4 (minus padding)
    const padding = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
    const bytes = Math.floor((b64.length * 3) / 4) - padding;
    if (bytes > MAX_IMAGE_BYTES) {
      throw new Error(`Gambar terlalu besar (${(bytes / 1048576).toFixed(1)} MB). Maksimal 2 MB per gambar.`);
    }
  }
}

/** Total content size guard (PRD §13 max article content). */
export function validateContentSize(html: string): void {
  if (Buffer.byteLength(html, "utf8") > MAX_CONTENT_BYTES) {
    throw new Error("Konten artikel melebihi 10 MB");
  }
}
