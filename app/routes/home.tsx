import type { Route } from "./+types/home";
import { PageLink } from "../components/page-link";
import { getMessages } from "../i18n/messages";
import { requireLocale } from "../site/not-found-response";
import { toolPath } from "../site/paths";
import { tools, toolsWithPage } from "../tools/registry";
import { toolCategories } from "../tools/types";

export function loader({ params }: Route.LoaderArgs) {
  const locale = requireLocale(params.locale);

  return {
    locale,
    groups: toolCategories.map((category) => ({
      category,
      tools: tools
        .filter((tool) => tool.category === category)
        .map((tool) => ({
          slug: tool.slug,
          name: tool.text[locale].name,
          description: tool.text[locale].description,
          hasPage: toolsWithPage.includes(tool),
        })),
    })),
  };
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [];
  const t = getMessages(loaderData.locale);
  return [
    { title: `${t.home.title} | ${t.siteName}` },
    { name: "description", content: t.home.metaDescription },
  ];
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { locale, groups } = loaderData;
  const t = getMessages(locale);

  return (
    <>
      <h1>{t.home.title}</h1>
      <p>{t.home.intro}</p>

      <h2>{t.home.toolsHeading}</h2>
      {groups.map((group) => (
        <section key={group.category}>
          <h3>{t.categories[group.category]}</h3>
          <ul>
            {group.tools.map((tool) => (
              <li key={tool.slug}>
                {tool.hasPage ? (
                  <PageLink to={toolPath(locale, tool.slug)}>
                    {tool.name}
                  </PageLink>
                ) : (
                  <>
                    <strong>{tool.name}</strong> ({t.home.soon})
                  </>
                )}
                <p>{tool.description}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <h2>{t.home.privacyHeading}</h2>
      <p>{t.home.privacyText}</p>
    </>
  );
}
