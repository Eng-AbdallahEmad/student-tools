import { useState } from "react";

import { ChoiceBubbles } from "../../components/choice-bubbles";
import { Icon } from "../../components/icon";
import { NumberedChoices } from "../../components/sheet-section";
import type { Localized } from "../../i18n/locales";
import { formatSizes } from "../../site/format-bytes";
import type { ToolData } from "../load-tool";
import type { Describe } from "../shared/batch-panels";
import { editedName } from "../shared/file-names";
import { batchToolSpec, ImageBatchTool } from "../shared/image-batch-tool";
import { checkPhoto, type ImageType } from "../shared/image-info";
import {
  accept,
  BeforeAfter,
  Caption,
  ChangeNotes,
} from "../shared/image-parts";
import { convert, imageTypes, type ConvertDone } from "./convert";
import { convertText, type ConvertText } from "./text";

const nameOfType = (type: ImageType) =>
  type === "webp" ? "WebP" : type.toUpperCase();

const spec = batchToolSpec<ImageType, ConvertDone>({
  work: (chosen, info, to, options) => convert(chosen, info, to, options),
  nameOf: (name, { type }) => editedName(name, type),
  zipName: "images-converted.zip",
  accept: `${accept},image/heic,image/heif,.heic,.heif`,
  check: checkPhoto,
});

const describeIn =
  (t: ConvertText): Describe<ImageType, ConvertDone> =>
  (state, to) => {
    if (state.name === "kept") {
      const text = t.rowSame(nameOfType(to));
      return { note: { look: "text-ink-quiet", text } };
    }
    const { version, instead, renamed } = state;
    const note =
      instead && t.instead(nameOfType(instead), nameOfType(version.type));
    return {
      fact: version.whitened ? t.whitened : renamed ? t.renamed : undefined,
      note: note ? { look: "text-warning", text: note } : undefined,
    };
  };
const describe: Localized<Describe<ImageType, ConvertDone>> = {
  ar: describeIn(convertText.ar),
  en: describeIn(convertText.en),
};

export function ImageConvert({ tool }: { tool: ToolData }) {
  const t = convertText[tool.locale];
  const [to, setTo] = useState<ImageType>("jpg");

  return (
    <ImageBatchTool
      tool={tool}
      t={t}
      spec={spec}
      describe={describe[tool.locale]}
      goal={to}
      question={() => (
        <NumberedChoices number={1} title={t.question}>
          <ChoiceBubbles
            name="new-format"
            value={to}
            onChange={(value) => setTo(value as ImageType)}
            choices={imageTypes.map((type) => ({
              value: type,
              label: nameOfType(type),
            }))}
          />
          <div className="px-3.5 pb-3 desk:px-7 desk:pb-4">
            <Caption>{t.about[to]}</Caption>
          </div>
        </NumberedChoices>
      )}
      one={(state, { shown }, goal) => {
        if (state.name === "kept") {
          return {
            tone: "success",
            title: t.same(nameOfType(goal)),
            children: <p>{t.sameWhy}</p>,
          };
        }
        const { version, instead, renamed } = state;
        const { type, dimensions } = version.changes;
        const [before, after] = formatSizes([shown.bytes, version.bytes]);
        const now = nameOfType(version.type);
        return {
          tone: instead ? "warning" : "success",
          title: t.done,
          children: (
            <>
              {type && (
                <BeforeAfter
                  t={t}
                  original={type.from === "WEBP" ? "WebP" : type.from}
                  result={now}
                />
              )}
              {instead ? (
                <p className="font-bold text-warning desk:text-lead">
                  {t.instead(nameOfType(instead), now)}
                </p>
              ) : (
                <p className="flex items-center gap-2 font-bold text-success desk:text-lead">
                  <span className="-ms-1">
                    <Icon name="check" />
                  </span>
                  {t.asWanted}
                </p>
              )}
              {version.whitened && <p>{t.whitened}</p>}
              <p>{renamed ? t.renamed : t.fileSize(before, after)}</p>
              <ChangeNotes t={t} changes={{ dimensions }} />
            </>
          ),
        };
      }}
      several={(items, goal) => {
        const instead = items.filter(
          ({ state }) => state.name === "done" && state.instead,
        ).length;
        return {
          warning: instead > 0,
          children: instead > 0 && (
            <p className="font-bold text-warning desk:text-lead">
              {t.someInstead(instead, nameOfType(goal))}
            </p>
          ),
        };
      }}
      credits={
        <>
          {t.decoder}{" "}
          <a
            href="/licenses/libheif.txt"
            className="inline-flex min-h-11 items-center font-bold text-line underline underline-offset-6 hover:text-action-strong hover:decoration-2"
          >
            {t.license}
          </a>
        </>
      }
    />
  );
}
