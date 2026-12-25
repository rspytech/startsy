// Answers leave gzip-packed, in one go. The compression package sent each one through a stream on another thread and chose brotli
// for browsers: ten times the processor time for a seventh fewer bytes, which a tenth of a processor can't spare.
import { gzipSync } from "node:zlib";

const FROM = 1000; // characters; smaller answers don't get smaller
export const packed = (req, res, next) => {
  const can = /\bgzip\b/.test(req.headers["accept-encoding"] || "");
  res.jsonText = (text) => { // JSON that is already written out
    res.type("json").vary("Accept-Encoding");
    return can && text.length >= FROM ? res.set("Content-Encoding", "gzip").send(gzipSync(text, { level: text.length > 50_000 ? 1 : 6 })) : res.send(text);
  };
  res.json = (data) => res.jsonText(JSON.stringify(data ?? null));
  next();
};
