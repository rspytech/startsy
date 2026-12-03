// Image uploads: checks the file really is a JPEG, PNG, WebP or GIF under 5 MB, then stores it on Cloudinary.
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import env from "../config/env.js";

if (!env.isTest) cloudinary.config(env.cloudinary);

export const imageUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

// Looks at the first bytes, not the file name or the browser's claim.
export function sniffImage(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.slice(0, 4).toString() === "RIFF" && buf.slice(8, 12).toString() === "WEBP") return "webp";
  if (buf.slice(0, 3).toString() === "GIF") return "gif";
  return null;
}

export async function storeImage(buffer, folder) {
  if (env.isTest) return `https://placehold.co/800x500/0A0A0A/1FD65C/png?text=test+image`;
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: `startsy_web/${folder}`, resource_type: "image" }, (err, r) =>
        err ? reject(err) : resolve(r.secure_url)
      )
      .end(buffer);
  });
}
