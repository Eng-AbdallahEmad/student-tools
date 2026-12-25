import { splitExtension } from "../../components/split-file-name";
import type { Finished } from "../shared/batch";
import { isNamedLike } from "../shared/file-names";
import { withChanges, type Changes, type Chosen } from "../shared/image-file";
import {
  mimeTypes,
  shownSize,
  type ImageInfo,
  type ImageType,
} from "../shared/image-info";
import { runImageJob } from "../shared/run-image-job";
import type { convertImage, Converted } from "./engine";

export const imageTypes: ImageType[] = ["jpg", "png", "webp"];

export type ConvertDone =
  | Extract<Finished, { name: "kept" }>
  | {
      name: "done";
      version: Converted & { changes: Changes };
      /** The content was right already, and only the name was wrong. */
      renamed?: true;
      /** This browser cannot save the type that the student wanted. */
      instead?: ImageType;
    };

type Run = (
  request: Parameters<typeof convertImage>[0],
  options: { signal: AbortSignal; onProgress: (share: number) => void },
) => Promise<Converted>;

/** Converts one image in its own worker. See runJob for how it ends. */
const runConvert: Run = (request, options) =>
  runImageJob<typeof request, Converted>({
    createWorker: () =>
      new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
    request,
    ...options,
  });

export async function convert(
  { file, shown }: Chosen,
  info: ImageInfo,
  to: ImageType,
  options: Parameters<Run>[1],
  run: Run = runConvert,
): Promise<ConvertDone> {
  // Saving a JPG as JPG again would only make it worse.
  if (info.type === to && !info.heic) {
    if (isNamedLike(shown.name, to)) return { name: "kept" };
    const size = shownSize(info);
    const { extension } = splitExtension(shown.name);
    return {
      name: "done",
      renamed: true,
      version: {
        blob: file.slice(0, file.size, mimeTypes[to]),
        bytes: file.size,
        type: to,
        ...size,
        original: size,
        whitened: false,
        changes: {
          type: extension
            ? { from: extension.toUpperCase(), to: to.toUpperCase() }
            : undefined,
        },
      },
    };
  }
  const converted = await run({ file, info, to }, options);
  return {
    name: "done",
    version: withChanges(info.heic ? "heic" : info.type, converted),
    instead: converted.type === to ? undefined : to,
  };
}
