import { Link, type LinkProps } from "react-router";

/** Internal links always load a real page, so ads and analytics stay correct. */
export function PageLink(props: Omit<LinkProps, "reloadDocument">) {
  return <Link {...props} reloadDocument />;
}
