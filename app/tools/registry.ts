import { gpaCalculator } from "./gpa-calculator/meta";
import { imageCompress } from "./image-compress/meta";
import { imageConvert } from "./image-convert/meta";
import { imageCrop } from "./image-crop/meta";
import { imageResize } from "./image-resize/meta";
import { imagesToPdf } from "./images-to-pdf/meta";
import { pdfMergeSplit } from "./pdf-merge-split/meta";
import type { Tool } from "./types";
import { videoCompress } from "./video-compress/meta";

/**
 * The single list of tools. Home, tool pages and the prerender list read it.
 * The order is the order of the answers on the home page.
 * Import it only from loaders and build config, so that phones do not download
 * the text of every tool.
 */
export const tools: readonly Tool[] = [
  imageCompress,
  imageConvert,
  pdfMergeSplit,
  imagesToPdf,
  imageCrop,
  imageResize,
  videoCompress,
  gpaCalculator,
];

export function selectToolsWithPage(
  allTools: readonly Tool[],
  includePlanned: boolean,
): Tool[] {
  return allTools.filter((tool) => includePlanned || tool.status === "live");
}

/**
 * Planned tools get a page in development and in the test-only preview build.
 * react-router.config.ts picks the build folder from this same flag, so planned
 * pages can never land in the folder that gets deployed.
 */
export const includePlannedTools =
  process.env.NODE_ENV === "development" ||
  process.env.INCLUDE_PLANNED_TOOLS === "true";

export const toolsWithPage = selectToolsWithPage(tools, includePlannedTools);
