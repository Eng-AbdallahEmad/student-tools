import {
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaArgs,
} from "react-router";

import { PageLink } from "../components/page-link";
import { getMessages } from "../i18n/messages";
import { notFound, requireLocale } from "../site/not-found-response";
import { homePath } from "../site/paths";
import { toolsWithPage } from "../tools/registry";

// Uses React Router's general types instead of "./+types/tool", because that
// file is only generated when at least one tool has a page (see routes.ts).

export function loader({ params }: LoaderFunctionArgs) {
  const locale = requireLocale(params.locale);
  const tool = toolsWithPage.find(({ slug }) => slug === params.slug);
  if (!tool) throw notFound();

  return { locale, status: tool.status, text: tool.text[locale] };
}

export function meta({ loaderData }: MetaArgs<typeof loader>) {
  if (!loaderData) return [];
  const { locale, text } = loaderData;
  return [
    { title: `${text.name} | ${getMessages(locale).siteName}` },
    { name: "description", content: text.description },
  ];
}

export default function ToolPage() {
  const { locale, status, text } = useLoaderData<typeof loader>();
  const t = getMessages(locale);

  return (
    <>
      <PageLink to={homePath(locale)}>{t.tool.backToTools}</PageLink>
      <h1>{text.name}</h1>
      <p>{text.description}</p>
      {status === "planned" && <p>{t.tool.planned}</p>}

      <h2>{t.tool.faqHeading}</h2>
      {text.faq.map((item) => (
        <section key={item.question}>
          <h3>{item.question}</h3>
          <p>{item.answer}</p>
        </section>
      ))}
    </>
  );
}
