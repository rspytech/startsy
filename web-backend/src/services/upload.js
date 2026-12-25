// Image uploads: checks the file really is a JPEG, PNG, WebP or GIF under 5 MB, then stores it on Cloudinary.
// The two packages it needs are loaded with the first upload: together they take as long as a fifth of the whole start, and
// everybody waits for a server that wakes up.
import { createRequire } from "node:module";
import env from "../config/env.js";

const load = createRequire(import.meta.url);
let cloud = null;
const cloudinary = () => { if (!cloud) { cloud = load("cloudinary").v2; cloud.config(env.cloudinary); } return cloud; };
const upTo = (mb) => {
  let form = null;
  return { single: (field) => (req, res, next) => { if (!form) { const multer = load("multer"); form = multer({ storage: multer.memoryStorage(), limits: { fileSize: mb * 1024 * 1024, files: 1 } }); } form.single(field)(req, res, next); } };
};

export const imageUpload = upTo(5);

// Looks at the first bytes, not the file name or the browser's claim.
export function sniffImage(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.slice(0, 4).toString() === "RIFF" && buf.slice(8, 12).toString() === "WEBP") return "webp";
  if (buf.slice(0, 3).toString() === "GIF") return "gif";
  return null;
}

// Files handed in with HQ work: an image (above) or a PDF, up to 10 MB.
export const fileUpload = upTo(10);
export const sniffFile = (buf) => sniffImage(buf) || (buf?.slice(0, 5).toString() === "%PDF-" ? "pdf" : null);

export async function storeFile(buffer, folder, kind) {
  if (kind !== "pdf") return storeImage(buffer, folder);
  if (env.isTest) return "https://res.cloudinary.com/test/raw/upload/test.pdf";
  return new Promise((resolve, reject) => {
    cloudinary().uploader
      .upload_stream({ folder: `startsy_web/${folder}`, resource_type: "raw", format: "pdf" }, (err, r) => (err ? reject(err) : resolve(r.secure_url)))
      .end(buffer);
  });
}

export async function storeImage(buffer, folder) {
  if (env.isTest) return `https://placehold.co/800x500/0A0A0A/1FD65C/png?text=test+image`;
  return new Promise((resolve, reject) => {
    cloudinary().uploader
      .upload_stream({ folder: `startsy_web/${folder}`, resource_type: "image" }, (err, r) =>
        err ? reject(err) : resolve(r.secure_url)
      )
      .end(buffer);
  });
}
