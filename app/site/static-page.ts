/**
 * Route handle for pages that ship without any JavaScript. The 404 page needs
 * this: hosts serve it at unknown URLs, where React Router cannot hydrate.
 */
export const staticPage = { static: true } as const;

export function isStaticHandle(handle: unknown): boolean {
  return handle === staticPage;
}
