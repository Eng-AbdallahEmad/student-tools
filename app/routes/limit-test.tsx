import { LimitTest } from "../tools/image-compress/preview/limit-test";

// The phone test. routes.ts adds it only in development and in the preview
// build.

export function meta() {
  return [
    { title: "Phone limit test" },
    { name: "robots", content: "noindex" },
  ];
}

export default function LimitTestRoute() {
  return <LimitTest />;
}
