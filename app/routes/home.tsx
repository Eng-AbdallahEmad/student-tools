import type { Route } from "./+types/home";
import { Icon } from "../components/icon";
import { PageLink } from "../components/page-link";
import { getMessages } from "../i18n/messages";
import { requireLocale } from "../site/not-found-response";
import { toolPath } from "../site/paths";
import { tools, toolsWithPage } from "../tools/registry";

export function loader({ params }: Route.LoaderArgs) {
  const locale = requireLocale(params.locale);
  const entries = tools.map((tool) => ({
    slug: tool.slug,
    study: tool.category === "study",
    hasPage: toolsWithPage.includes(tool),
    name: tool.text[locale].name,
    description: tool.text[locale].description,
    problem: tool.text[locale].problem,
  }));

  return {
    locale,
    fileTools: entries.filter(({ study }) => !study),
    studyTools: entries.filter(({ study }) => study),
  };
}

type Entry = Route.ComponentProps["loaderData"]["fileTools"][number];

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [];
  const t = getMessages(loaderData.locale);
  return [
    { title: `${t.home.metaTitle} | ${t.siteName}` },
    { name: "description", content: t.home.metaDescription },
  ];
}

const row = "px-3.5 desk:h-full desk:px-7";
const linkRow = `${row} group transition-colors hover:bg-tint focus-visible:-outline-offset-4`;

/** A file problem as one answer of the sheet. Its bubble fills on hover. */
function Answer({
  tool,
  letter,
  to,
  soon,
}: {
  tool: Entry;
  letter: string;
  to: string;
  soon: string;
}) {
  const layout =
    "grid min-h-15.5 grid-cols-[2.375rem_1fr] items-center gap-3 py-2 desk:min-h-22 desk:grid-cols-[3rem_1fr] desk:gap-4 desk:py-3.5";
  const bubble =
    "grid size-9.5 place-items-center rounded-full border-2 pb-0.5 font-display text-lead leading-none font-bold transition-colors desk:size-12 desk:text-title";
  const text = (
    <span className="min-w-0">
      <span className="block text-body leading-normal font-bold desk:text-lead">
        {tool.problem}
      </span>
      <span
        className={`block text-note font-bold desk:text-small ${tool.hasPage ? "text-line" : ""}`}
      >
        {tool.name}
        {!tool.hasPage && ` (${soon})`}
      </span>
    </span>
  );

  if (!tool.hasPage) {
    return (
      <div className={`${row} ${layout} text-ink-quiet`}>
        <span
          aria-hidden="true"
          className={`${bubble} border-dashed border-ink-quiet`}
        >
          {letter}
        </span>
        {text}
      </div>
    );
  }
  return (
    <PageLink to={to} className={`${linkRow} ${layout}`}>
      <span
        aria-hidden="true"
        className={`${bubble} border-line text-line group-hover:border-pencil group-hover:bg-pencil group-hover:text-ground group-focus-visible:border-pencil group-focus-visible:bg-pencil group-focus-visible:text-ground group-active:bg-pencil group-active:text-ground`}
      >
        {letter}
      </span>
      {text}
    </PageLink>
  );
}

function StudyTool({
  tool,
  to,
  soon,
}: {
  tool: Entry;
  to: string;
  soon: string;
}) {
  const layout = "block min-h-15 py-2.5 desk:py-4";
  const text = (
    <>
      <span className="block leading-normal font-bold desk:text-lead">
        {tool.name}
        {!tool.hasPage && ` (${soon})`}
      </span>
      <span className="block text-note desk:text-small">
        {tool.description}
      </span>
    </>
  );
  return tool.hasPage ? (
    <PageLink to={to} className={`${linkRow} ${layout}`}>
      {text}
    </PageLink>
  ) : (
    <div className={`${row} ${layout} text-ink-quiet`}>{text}</div>
  );
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { locale, fileTools, studyTools } = loaderData;
  const t = getMessages(locale);
  const rows = Math.ceil(fileTools.length / 2);

  return (
    <>
      <div className="px-3.5 pt-3 pb-1 desk:grid desk:grid-cols-[1.2fr_1fr] desk:items-end desk:gap-12 desk:px-7 desk:pt-11 desk:pb-7">
        <h1 className="heading text-head desk:text-hero">{t.home.title}</h1>
        <div>
          <p className="desk:text-lead">{t.home.intro}</p>
          <a
            href="#study"
            className="inline-block py-2 font-bold text-line underline underline-offset-6 hover:decoration-2"
          >
            {t.home.studyHeading}
            <span className="ms-1.5 inline-block align-middle">
              <Icon name="arrowDown" small />
            </span>
          </a>
        </div>
      </div>

      <ol
        role="list"
        className="border-t-2 border-line desk:grid desk:auto-cols-fr desk:grid-flow-col desk:grid-rows-[repeat(var(--rows),auto)]"
        style={{ "--rows": rows } as React.CSSProperties}
      >
        {fileTools.map((tool, index) => (
          <li
            key={tool.slug}
            className={`border-line ${index === 0 ? "" : index === rows ? "border-t-[1.5px] desk:border-t-0" : "border-t-[1.5px]"} ${index >= rows ? "desk:border-s-2" : ""}`}
          >
            <Answer
              tool={tool}
              letter={t.home.letters[index] ?? String(index + 1)}
              to={toolPath(locale, tool.slug)}
              soon={t.home.soon}
            />
          </li>
        ))}
        {/* Keeps the ruled column complete when the number of tools is odd. */}
        {fileTools.length % 2 === 1 && (
          <li
            aria-hidden="true"
            className="hidden border-s-2 border-t-[1.5px] border-line desk:block"
          />
        )}
      </ol>

      <section aria-labelledby="study">
        <h2
          id="study"
          className="border-y-2 border-line bg-tint px-3.5 py-2 font-display text-title font-bold desk:px-7 desk:py-3 desk:text-title-lg"
        >
          {t.home.studyHeading}
        </h2>
        <ul role="list" className="desk:grid desk:grid-cols-3">
          {studyTools.map((tool) => (
            <li
              key={tool.slug}
              className="border-line not-first:border-t-[1.5px] desk:border-e-2 desk:nth-[-n+3]:border-t-0 desk:nth-[3n]:border-e-0"
            >
              <StudyTool
                tool={tool}
                to={toolPath(locale, tool.slug)}
                soon={t.home.soon}
              />
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t-2 border-line px-3.5 pt-7 pb-8 desk:px-7 desk:pt-11 desk:pb-12">
        <h2 className="heading text-title desk:text-title-lg">
          {t.home.privacyHeading}
        </h2>
        <p className="max-w-prose">{t.home.privacyText}</p>
      </section>
    </>
  );
}
