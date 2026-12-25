import { serveJob } from "../shared/serve-job";
import { writePdf, type ImagePage } from "./document";

/** Puts the finished images into one PDF. */
serveJob<ImagePage[], Blob>(async (pages, onProgress) => {
  const bytes = await writePdf(pages, onProgress);
  return new Blob([bytes as Uint8Array<ArrayBuffer>], {
    type: "application/pdf",
  });
});
