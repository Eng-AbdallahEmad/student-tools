import { JobError } from "../shared/job-error";
import { serveJob } from "../shared/serve-job";
import {
  assemble,
  inspect,
  PdfError,
  type PagePick,
  type PdfInfo,
  type PdfProblem,
} from "./document";

// All work with pdf-lib happens here, so a large file never stops the page.

export type InspectRequest = { inspect: File };
export type AssembleRequest = { files: File[]; picks: PagePick[] };
export type InspectResult = { info: PdfInfo } | { problem: PdfProblem };

async function read(file: File): Promise<Uint8Array> {
  try {
    return new Uint8Array(await file.arrayBuffer());
  } catch {
    // It was moved or deleted after the student chose it.
    throw new JobError("unreadable");
  }
}

serveJob<InspectRequest | AssembleRequest, InspectResult | Blob>(
  async (request, onProgress) => {
    if ("inspect" in request) {
      const bytes = await read(request.inspect);
      try {
        return { info: await inspect(bytes) };
      } catch (error) {
        if (error instanceof PdfError) return { problem: error.problem };
        throw error;
      }
    }
    const { files, picks } = request;
    onProgress(0);
    const bytes = await assemble(
      (index) => read(files[index]),
      picks,
      onProgress,
    );
    return new Blob([bytes as Uint8Array<ArrayBuffer>], {
      type: "application/pdf",
    });
  },
);
