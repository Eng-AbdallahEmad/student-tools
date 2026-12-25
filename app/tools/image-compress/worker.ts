import type { ImageInfo, ImageType } from "../shared/image-info";
import { serveImageJob } from "../shared/serve-image-job";
import type { SavedImage } from "../shared/image-file";
import { compressImage, sameStrips } from "./engine";
import type { Goal } from "./goal";
import { lessClarity, normalClarity } from "./search";

export interface CompressRequest {
  file: Blob;
  info: ImageInfo;
  goal: Goal;
  /** The type of the result, when only one will do. */
  as?: ImageType;
  /**
   * The version that the student has now. When it is there, the job makes a
   * smaller one with less clarity, and a strip of both to compare.
   */
  current?: Blob;
}

export interface CompressResult {
  version: SavedImage;
  /** The same part of the current and of the new version. */
  strips?: Blob[];
}

serveImageJob<CompressRequest, CompressResult>(async (request, onProgress) => {
  const { current, ...job } = request;
  const version = await compressImage({
    ...job,
    clarity: current ? lessClarity : normalClarity,
    onProgress,
  });
  if (!current) return { version };
  return { version, strips: await sameStrips([current, version.blob]) };
});
