import type { ReactNode } from "react";

import { getMessages } from "../i18n/messages";
import { toolPath } from "../site/paths";
import type { ToolData } from "../tools/load-tool";
import { AdSlot } from "./ad-slot";
import { Icon } from "./icon";
import { PageLink } from "./page-link";
import { StepNumber } from "./sheet-section";
import { useDropGuard } from "./use-drop-guard";

/** The frame of every tool page: identity, the tool itself, then help. */
export function ToolPage({
  tool,
  ads = true,
  credits,
  children,
}: {
  tool: ToolData;
  /** False while a tool works and after an error. */
  ads?: boolean;
  /** Whose work the tool uses, at the end of the page. */
  credits?: ReactNode;
  children: ReactNode;
}) {
  const { locale, text, related } = tool;
  const t = getMessages(locale);
  useDropGuard();

  return (
    <>
      <div className="desk:grid desk:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="px-3.5 pt-3 pb-3.5 desk:border-e-2 desk:border-line desk:p-7">
          <h1 className="heading text-head desk:text-head-lg">{text.name}</h1>
          <p className="text-pretty desk:text-lead">{text.description}</p>
          <p className="mt-4 hidden gap-2 text-small desk:flex">
            <span className="-ms-1 mt-0.5 text-line">
              <Icon name="device" small />
            </span>
            {text.privacy ?? t.tool.privacy}
          </p>
        </div>
        <div className="min-w-0 desk:*:first:border-t-0">{children}</div>
      </div>

      <div className="grid gap-8 border-t-2 border-line px-3.5 pt-7 pb-8 *:min-w-0 desk:grid-cols-2 desk:gap-x-14 desk:gap-y-11 desk:px-7 desk:pt-11 desk:pb-12">
        {text.steps && (
          <section>
            <h2 className="heading text-title desk:text-title-lg">
              {t.tool.stepsHeading}
            </h2>
            <ol role="list" className="mt-1 grid gap-2">
              {text.steps.map((step, index) => (
                <li key={step} className="flex gap-2.5">
                  <StepNumber>{index + 1}</StepNumber>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
        {related.length > 0 && (
          <section>
            <h2 className="heading text-title desk:text-title-lg">
              {t.tool.relatedHeading}
            </h2>
            <ul role="list" className="flex flex-wrap gap-x-6">
              {related.map(({ slug, name }) => (
                <li key={slug}>
                  <PageLink
                    to={toolPath(locale, slug)}
                    className="flex min-h-11 items-center font-bold text-line underline underline-offset-6 hover:text-action-strong hover:decoration-2"
                  >
                    {name}
                  </PageLink>
                </li>
              ))}
            </ul>
          </section>
        )}
        {ads && (
          <div className="desk:col-span-full empty:hidden">
            <AdSlot size="box" label={t.ad} />
          </div>
        )}
        <section className="desk:col-span-full">
          <h2 className="heading text-title desk:text-title-lg">
            {t.tool.faqHeading}
          </h2>
          <div className="grid gap-4">
            {text.faq.map(({ question, answer }) => (
              <div key={question} className="max-w-prose">
                <h3 className="font-bold">{question}</h3>
                <p className="text-pretty">{answer}</p>
              </div>
            ))}
          </div>
        </section>
        {ads && (
          <div className="desk:col-span-full empty:hidden">
            <AdSlot size="banner" label={t.ad} />
          </div>
        )}
        {credits && (
          <p className="text-note text-ink-quiet desk:col-span-full">
            {credits}
          </p>
        )}
      </div>
    </>
  );
}
