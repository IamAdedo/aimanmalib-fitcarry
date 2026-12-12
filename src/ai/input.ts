// Server only. Turns an upload into one content block for the model, after checking its real type from the bytes
// (never the file name), its size, PDF page count and text length (PRD 5.4, limits in config/limits.json).
import { createHash } from "node:crypto";
import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import { limitsConfig } from "./settings";

export type Sniffed = "image/jpeg" | "image/png" | "image/webp" | "application/pdf" | null;

export type PreparedBlock =
  | { type: "image"; source: { type: "base64"; media_type: "image/jpeg"; data: string } }
  | { type: "document"; source: { type: "base64"; media_type: "application/pdf"; data: string } }
  | { type: "text"; text: string };

export type Prepared = { ok: true; block: PreparedBlock; hash: string; kind: "image" | "pdf" | "text" };
export type Rejected = { ok: false; reason: "empty" | "too_big" | "type" | "pages" | "text_long" | "unreadable" };

const startsWith = (bytes: Uint8Array, sig: number[], at = 0) => sig.every((b, i) => bytes[at + i] === b);

/** Detects the file type from its first bytes. */
export function sniffType(bytes: Uint8Array): Sniffed {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf";
  return null;
}

export function sha256(data: Uint8Array | string): string {
  return createHash("sha256").update(data).digest("hex");
}

export async function prepareFile(bytes: Uint8Array, limits = limitsConfig.upload): Promise<Prepared | Rejected> {
  if (bytes.length === 0) return { ok: false, reason: "empty" };
  if (bytes.length > limits.maxBytes) return { ok: false, reason: "too_big" };
  const type = sniffType(bytes);
  if (type === null || (type !== "application/pdf" && !limits.imageTypes.includes(type))) {
    return { ok: false, reason: "type" };
  }
  const hash = sha256(bytes);
  if (type === "application/pdf") {
    let pages: number;
    try {
      pages = (await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false })).getPageCount();
    } catch {
      return { ok: false, reason: "unreadable" };
    }
    if (pages < 1) return { ok: false, reason: "unreadable" };
    if (pages > limits.maxPdfPages) return { ok: false, reason: "pages" };
    const data = Buffer.from(bytes).toString("base64");
    return { ok: true, hash, kind: "pdf", block: { type: "document", source: { type: "base64", media_type: "application/pdf", data } } };
  }
  try {
    // rotate() applies the phone's EXIF orientation; metadata (location, device) is dropped by re-encoding.
    const jpeg = await sharp(bytes, { limitInputPixels: 80_000_000 })
      .rotate()
      .resize({ width: limits.maxImagePx, height: limits.maxImagePx, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: limits.jpegQuality })
      .toBuffer();
    return { ok: true, hash, kind: "image", block: { type: "image", source: { type: "base64", media_type: "image/jpeg", data: jpeg.toString("base64") } } };
  } catch {
    return { ok: false, reason: "unreadable" };
  }
}

export function prepareText(text: string, limits = limitsConfig.upload): Prepared | Rejected {
  const clean = text.replace(/\r\n?/g, "\n").trim();
  if (!clean) return { ok: false, reason: "empty" };
  if (clean.length > limits.maxTextChars) return { ok: false, reason: "text_long" };
  return { ok: true, hash: sha256(clean), kind: "text", block: { type: "text", text: clean } };
}
