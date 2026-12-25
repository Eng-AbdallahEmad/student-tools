import type { ImageInfo } from "../shared/image-info";
import { serveJob } from "../shared/serve-job";
import {
  compressImage,
  requireSupport,
  sameStrips,
  type Compressed,
} from "./engine";
import type { Goal } from "./goal";
import { lessClarity, normalClarity } from "./search";

export interface CompressRequest {
  file: Blob;
  info: ImageInfo;
  goal: Goal;
  /**
   * The version that the student has now. When it is there, the job makes a
   * smaller one with less clarity, and a strip of both to compare.
   */
  current?: Blob;
}

export interface CompressResult {
  version: Compressed;
  /** The same part of the current and of the new version. */
  strips?: Blob[];
}

serveJob<CompressRequest, CompressResult>(async (request, onProgress) => {
  requireSupport();
  const { current, ...job } = request;
  const version = await compressImage({
    ...job,
    clarity: current ? lessClarity : normalClarity,
    onProgress,
  });
  if (!current) return { version };
  return { version, strips: await sameStrips([current, version.blob]) };
});
