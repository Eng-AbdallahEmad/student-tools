import { useCallback, useRef, useState } from "react";

import { Actions, Button } from "../../components/button";
import { ChoiceBubbles } from "../../components/choice-bubbles";
import { FileName } from "../../components/file-name";
import {
  NumberedChoices,
  NumberedSection,
  StatusSection,
} from "../../components/sheet-section";
import { ToolPage } from "../../components/tool-page";
import { ToolStage } from "../../components/tool-stage";
import { getMessages } from "../../i18n/messages";
import { formatBytes } from "../../site/format-bytes";
import { runCompress } from "../image-compress/run";
import type { ToolData } from "../load-tool";
import { LicenseLink } from "../shared/credits-link";
import { goBack, remember, type Remembered } from "../shared/earlier";
import { mayPass, type Problem, type SavedImage } from "../shared/image-file";
import {
  DecoderCredits,
  FirstChoice,
  ProgressFigure,
} from "../shared/image-panels";
import { Caption } from "../shared/image-parts";
import { JobError } from "../shared/job-error";
import { keep, moveTo, remove } from "../shared/order";
import { pictureBox } from "../shared/picture-box";
import { createQueue } from "../shared/queue";
import { ResultFigures } from "../shared/result-figures";
import { saveFile } from "../shared/save-file";
import { sortableText } from "../shared/sortable-list";
import {
  addItems,
  dropRefused,
  emptyList,
  learn,
  undoItem,
  unknownIn,
} from "../shared/usable-list";
import { useSteps, type Step } from "../shared/use-steps";
import {
  foundIn,
  itemFrom,
  pdfName,
  placesByName,
  type ImageItem,
  type ImageList,
} from "./images";
import { ImagesPanel, NoneUsablePanel, type AskPicture } from "./images-panel";
import {
  bytesFor,
  goalFor,
  layoutOf,
  pageChoices,
  qualityChoices,
  turned,
  type PageChoice,
  type QualityChoice,
} from "./plan";
import { runPicture, runWrite } from "./run";
import { pdfText } from "./text";

interface Settings {
  page: PageChoice;
  quality: QualityChoice;
}

interface Chosen extends Remembered<Done> {
  name: "chosen";
  images: ImageList;
}

interface Done extends Remembered<Done> {
  name: "done";
  from: Chosen;
  settings: Settings;
  made: {
    blob: Blob;
    name: string;
    pages: number;
    /** A transparent image got a white background. */
    whitened: boolean;
    /** The student asked for a smaller file, and there is none. */
    notSmaller: boolean;
  };
}

type State =
  | { name: "empty" }
  | Chosen
  | {
      name: "working";
      from: Chosen;
      share: number;
      /** Which image is open now. Null while the pages are put together. */
      position: number | null;
    }
  | {
      name: "problem";
      from: Chosen;
      settings: Settings;
      problem: Problem;
      /** The image that did not work. Null when it was about the whole file. */
      item: ImageItem | null;
    }
  | Done;

const problemOf = (error: unknown): Problem =>
  error instanceof JobError ? error.code : "failed";

export function ImagesToPdf({ tool }: { tool: ToolData }) {
  const { locale, text } = tool;
  const t = pdfText[locale];
  const sortable = sortableText[locale];
  const [state, steps] = useSteps<State>({ name: "empty" });
  const [settings, setSettings] = useState<Settings>({
    page: "a4-margins",
    quality: "clear",
  });
  const nextId = useRef(1);
  /** One open image at a time, also for the small pictures. */
  const [queue] = useState(createQueue);
  /** Images that are ready, so another page or order needs no new work. */
  const ready = useRef(new Map<string, SavedImage>());

  const change = useCallback(
    (
      how: (images: ImageList) => ImageList,
      step: Step<State> = steps.current(),
    ) =>
      step.update((now) =>
        now.name === "chosen" ? { ...now, images: how(now.images) } : now,
      ),
    [steps],
  );

  /** Reads the first bytes of the images that are not known yet. */
  function check(step: Step<State>, items: ImageItem[]) {
    for (const item of items) {
      void item.check.then((result) =>
        change((now) => learn(now, item.id, foundIn(item, result)), step),
      );
    }
  }

  const askPicture = useCallback<AskPicture>(
    (item, signal) => {
      const { id, file, info } = item;
      if (!info) return;
      const step = steps.current();
      const size = pictureBox * Math.min(3, window.devicePixelRatio);
      queue(signal, () => runPicture({ file, info, size }, signal)).then(
        (picture) => change((now) => learn(now, id, { picture }), step),
        (error) => {
          // Better now than after a minute of work. Anything else may pass.
          if (error instanceof JobError && error.code === "damaged") {
            const problem = { name: "problem", problem: "damaged" } as const;
            change((now) => learn(now, id, { problem }), step);
          }
        },
      );
    },
    [steps, queue, change],
  );

  function choose(files: File[]) {
    const items = files.map((file) => {
      nextId.current += 1;
      return itemFrom(file, nextId.current);
    });
    if (state.name === "chosen") {
      const none = state.images.list.items.length === 0;
      // After "none of the images can be used", the student starts again.
      change((now) => addItems(none ? { ...now, refused: [] } : now, items));
      check(steps.current(), items);
      return;
    }
    const images = addItems(emptyList<ImageItem>(), items);
    check(steps.go({ name: "chosen", images }), items);
  }

  function tryAgain(id: number) {
    if (state.name !== "chosen") return;
    const old = state.images.refused.find((item) => item.id === id);
    if (!old) return;
    const item = { ...itemFrom(old.file, id), turns: old.turns };
    change((now) =>
      learn(dropRefused(now, id, true), id, { check: item.check }),
    );
    check(steps.current(), [item]);
  }

  async function make(
    from: Chosen,
    wanted: Settings,
    /** The size that the student wants to get below. */
    tooLarge = Infinity,
  ) {
    const { items } = from.images.list;
    const count = items.length;
    const step = steps.go({ name: "working", from, share: 0, position: 1 });
    const { signal } = step;
    let current: ImageItem | null = null;
    // Putting the pages together takes about as long as half an image.
    const show = (done: number, position: number | null) =>
      step.update({
        name: "working",
        from,
        share: done / (count + 0.5),
        position,
      });
    try {
      const pages = [];
      let whitened = false;
      for (const [index, item] of items.entries()) {
        current = item;
        const { info } = item;
        // The button waits for this, so it is only here for the compiler.
        if (!info) throw new JobError("failed");
        const goal = goalFor(item.shown, info, wanted.quality, count);
        const key = `${item.id} ${goal.by === "size" ? goal.bytes : ""}`;
        const known = ready.current.get(key);
        const { version } = known
          ? { version: known }
          : await queue(signal, () =>
              runCompress(
                { file: item.file, info, goal, as: "jpg" },
                {
                  signal,
                  onProgress: (share) => show(index + share, index + 1),
                },
              ),
            );
        ready.current.set(key, version);
        whitened ||= Boolean(version.whitened);
        const turns = item.turns % 4;
        pages.push({
          jpg: version.blob,
          turns,
          layout: layoutOf(turned(version, turns), wanted.page),
        });
        show(index + 1, Math.min(index + 2, count));
      }
      current = null;
      show(count, null);
      const blob = await runWrite(pages, {
        signal,
        onProgress: (share) => show(count + share / 2, null),
      });
      step.update({
        name: "done",
        from,
        settings: wanted,
        made: {
          blob,
          name: pdfName(items[0].file.name),
          pages: count,
          whitened,
          notSmaller: blob.size >= tooLarge,
        },
        earlier: from.earlier,
      });
    } catch (error) {
      const problem = problemOf(error);
      const refuse = current && !mayPass(problem) && problem !== "unsupported";
      step.update({
        name: "problem",
        // The image leaves the list, so the others can be used without it.
        from:
          current && refuse
            ? {
                ...from,
                images: learn(from.images, current.id, {
                  problem: { name: "problem", problem },
                }),
              }
            : from,
        settings: wanted,
        problem,
        item: current,
      });
    }
  }

  /** Back to the images, with what is not known yet about them. */
  function open(from: Chosen) {
    check(steps.go(from), unknownIn(from.images));
  }

  const backTo = (earlier: Done | null) =>
    earlier ? () => void steps.go(earlier) : undefined;
  const backButton = (back?: () => void) =>
    back && (
      <Button variant="secondary" onClick={back}>
        {t.backToEarlier}
      </Button>
    );

  const count = state.name === "chosen" ? state.images.list.items.length : 1;
  const questions = (
    <>
      <NumberedChoices number={1} title={t.page}>
        <ChoiceBubbles
          name="page"
          value={settings.page}
          onChange={(value) =>
            setSettings((now) => ({ ...now, page: value as PageChoice }))
          }
          choices={pageChoices.map((value) => ({
            value,
            label: t.pageNames[value],
          }))}
        />
        <div className="px-3.5 pb-3 desk:px-7 desk:pb-4">
          <Caption>{t.aboutPage[settings.page]}</Caption>
        </div>
      </NumberedChoices>
      <NumberedChoices number={2} title={t.quality}>
        <ChoiceBubbles
          name="quality"
          value={settings.quality}
          onChange={(value) =>
            setSettings((now) => ({ ...now, quality: value as QualityChoice }))
          }
          choices={qualityChoices.map((value) => ({
            value,
            label: t.qualityNames[value],
          }))}
        />
        <div className="px-3.5 pb-3 desk:px-7 desk:pb-4">
          <Caption>
            {t.aboutQuality(
              settings.quality,
              formatBytes(bytesFor(settings.quality, Math.max(1, count))),
            )}
          </Caption>
        </div>
      </NumberedChoices>
    </>
  );

  function panel() {
    switch (state.name) {
      case "empty":
        return (
          <NumberedSection title={t.images}>
            <FirstChoice
              t={t}
              privacy={text.privacy ?? getMessages(locale).tool.privacy}
              onFiles={choose}
            />
          </NumberedSection>
        );
      case "chosen": {
        const { images, earlier } = state;
        const { list, refused } = images;
        if (
          list.items.length + list.removed.length === 0 &&
          refused.length > 0 &&
          !earlier?.length
        ) {
          return (
            <NoneUsablePanel
              t={t}
              items={refused}
              onTryAgain={tryAgain}
              onFiles={choose}
            />
          );
        }
        const changeList = (how: (now: typeof list) => typeof list) =>
          change((now) => ({ ...now, list: how(now.list) }));
        return (
          <>
            {questions}
            <ImagesPanel
              t={t}
              sortable={sortable}
              number={3}
              images={images}
              onMove={(from, to) =>
                changeList((now) => ({
                  ...now,
                  items: moveTo(now.items, from, to),
                }))
              }
              onRemove={(index) =>
                changeList((now) => remove(now, (_, at) => at === index))
              }
              onTurn={turn}
              onAsk={askPicture}
              onByName={() =>
                changeList((now) => keep(now, placesByName(now.items)))
              }
              onUndo={() => change(undoItem)}
              onDropRefused={(id) => change((now) => dropRefused(now, id))}
              onTryAgain={tryAgain}
              onFiles={choose}
              onMake={() => void make(state, settings)}
              onBack={backTo(goBack(earlier))}
            />
          </>
        );
      }
      case "working": {
        const { share, position, from } = state;
        const place =
          position === null
            ? t.writing
            : t.imageOf(position, from.images.list.items.length);
        return (
          <StatusSection tone="working" title={t.making}>
            <p className="font-bold">{place}</p>
            <ProgressFigure
              t={t}
              label={t.making}
              position={place}
              percent={share * 100}
            />
            <Caption>{t.keepOpenPdf}</Caption>
            <Actions>
              <Button variant="secondary" onClick={() => open(from)}>
                {t.cancel}
              </Button>
            </Actions>
          </StatusSection>
        );
      }
      case "problem": {
        const { from, settings: wanted, problem, item } = state;
        const { title, text: why } = t.problems[problem];
        const again = mayPass(problem);
        return (
          <StatusSection tone="danger" title={title}>
            {item && <FileName name={item.shown.name} />}
            <p>{why}</p>
            <Actions>
              {again && (
                <Button onClick={() => void make(from, wanted)}>
                  {t.tryAgain}
                </Button>
              )}
              <Button
                variant={again ? "secondary" : "primary"}
                onClick={() => open(from)}
              >
                {t.backToImages}
              </Button>
              {backButton(backTo(goBack(from.earlier)))}
            </Actions>
            <Caption>{t.notMadePdf}</Caption>
          </StatusSection>
        );
      }
      case "done": {
        const { made, from, settings: used } = state;
        const other = used.quality === "clear" ? "small" : "clear";
        const next = { ...from, earlier: remember(state, true) };
        return (
          <StatusSection tone="success" title={t.ready}>
            <FileName name={made.name} />
            <ResultFigures t={t} pages={made.pages} bytes={made.blob.size} />
            <Caption>
              {t.pageNames[used.page]} · {t.qualityNames[used.quality]}
            </Caption>
            {made.notSmaller && (
              <p className="font-bold text-warning">{t.notSmaller}</p>
            )}
            {made.whitened && <p>{t.whitened}</p>}
            <Actions>
              <Button
                icon="download"
                onClick={() => saveFile(made.blob, made.name)}
              >
                {t.downloadPdf}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  const changed = { ...used, quality: other } as const;
                  setSettings(changed);
                  void make(
                    next,
                    changed,
                    other === "small" ? made.blob.size : undefined,
                  );
                }}
              >
                {other === "small" ? t.makeSmaller : t.makeClearer}
              </Button>
              <Button variant="secondary" onClick={() => open(next)}>
                {t.again}
              </Button>
              {backButton(backTo(goBack(state.earlier, state)))}
              <Button
                variant="secondary"
                onClick={() => {
                  ready.current.clear();
                  steps.go({ name: "empty" });
                }}
              >
                {t.another}
              </Button>
            </Actions>
            <Caption>{t.unchangedImages}</Caption>
          </StatusSection>
        );
      }
    }
  }

  const turn = useCallback(
    (id: number) =>
      change((now) => ({
        ...now,
        list: {
          ...now.list,
          items: now.list.items.map((item) =>
            item.id === id ? { ...item, turns: item.turns + 1 } : item,
          ),
        },
      })),
    [change],
  );

  function announcement(): string {
    if (state.name === "working") {
      // Every percent would never let a screen reader finish a sentence.
      const quarter = Math.floor(state.share * 4) * 25;
      return quarter > 0 && quarter < 100 ? t.progress(quarter) : "";
    }
    return state.name === "done"
      ? t.pdfNow(state.made.pages, formatBytes(state.made.blob.size))
      : "";
  }

  const ads =
    state.name === "empty" ||
    state.name === "done" ||
    (state.name === "chosen" && state.images.refused.length === 0);
  return (
    <ToolPage
      tool={tool}
      ads={ads}
      credits={
        <>
          <DecoderCredits t={t} /> <br />
          {t.credits} <LicenseLink file="pdf-tools" label={t.license} />
        </>
      }
    >
      <ToolStage state={state.name} announcement={announcement()}>
        {panel()}
      </ToolStage>
    </ToolPage>
  );
}
