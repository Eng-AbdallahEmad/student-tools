import type { Page } from "@playwright/test";

import { fixture } from "./tool-helpers";

// Changes a few bytes of the real iPhone photo, so that it says something else
// about itself. See e2e/fixtures/README.md for the photo.

const real = fixture("iphone.heic");
const at = (text: string, from = 0) => {
  const index = real.indexOf(text, from, "latin1");
  if (index < 0) throw new Error(`no ${text}`);
  return index;
};

/** The properties of the photo itself start here, inside its ipma entry. */
const ownProperties = at("ipma") + 8 + 4 + 6 * 6 + 3;

export function heicWith({
  size,
  alpha,
  turn,
  otherTurn,
  cropped,
}: {
  size?: { width: number; height: number };
  /** Its second image, a gain map, says that it is transparency. */
  alpha?: boolean;
  /** Quarter turns to the left, for the photo. */
  turn?: number;
  /** Another turn, only for the second image, and later in the file. */
  otherTurn?: number;
  /** The photo gets the clean aperture of the second image: 756×425. */
  cropped?: boolean;
}): Buffer<ArrayBuffer> {
  const file = Buffer.from(real);
  if (size) {
    const own = Buffer.alloc(8);
    own.writeUInt32BE(1512, 0);
    own.writeUInt32BE(850, 4);
    const place = file.indexOf(own);
    file.writeUInt32BE(size.width, place);
    file.writeUInt32BE(size.height, place + 4);
  }
  if (alpha) {
    const old = "urn:com:apple:photo:2020:aux:hdrgainmap";
    file.write(
      "urn:mpeg:hevc:2015:auxid:1".padEnd(old.length, "\0"),
      at(old),
      "latin1",
    );
  }
  if (turn !== undefined) file[at("irot") + 4] = turn;
  if (otherTurn !== undefined) {
    const clap = at("clap");
    file.write("irot", clap, "latin1");
    file[clap + 4] = otherTurn;
  }
  if (cropped) file[ownProperties + 3] = 0x80 | 9;
  return file;
}

/** What the fake decoder does with every photo. */
type Outcome =
  | { width: number; height: number; clearRight?: boolean }
  | "gives nothing"
  | "breaks";

/**
 * Stands in for libheif, for photos that are too large or too rare to keep
 * here, and for a phone without memory. The rest of the page stays real.
 */
export async function fakeDecoder(page: Page, outcome: Outcome) {
  await page.route("**/libheif*.mjs", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `const outcome = ${JSON.stringify(outcome)};
        const photo = {
          is_primary: () => true,
          get_width: () => outcome.width ?? 1512,
          get_height: () => outcome.height ?? 850,
          display(target, done) {
            if (outcome === "gives nothing") return void setTimeout(() => done(null));
            if (outcome === "breaks") return void setTimeout(async () => { throw new RangeError("memory"); });
            const { data, width } = target;
            new Uint32Array(data.buffer).fill(0xff3c5a14);
            if (outcome.clearRight) {
              for (let i = 3; i < data.length; i += 4) {
                if (((i - 3) / 4) % width >= width / 2) data.fill(0, i - 3, i + 1);
              }
            }
            setTimeout(() => done(target));
          },
        };
        export default () => ({ HeifDecoder: class { decode() { return [photo]; } } });`,
    }),
  );
}

/** Every canvas for a real image is refused, as when the memory is full. */
export async function noRoom(page: Page) {
  await page.route("**/assets/worker-*.js", async (route) => {
    const response = await route.fetch();
    const patch = `const context = OffscreenCanvas.prototype.getContext;
      OffscreenCanvas.prototype.getContext = function (...args) {
        return this.width > 1 ? null : context.apply(this, args);
      };`;
    await route.fulfill({ response, body: patch + (await response.text()) });
  });
}
