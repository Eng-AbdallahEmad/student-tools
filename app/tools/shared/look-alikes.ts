import { phoneStem } from "../../components/file-name";

/**
 * A phone leaves out the middle of a long name. Returns the names that would
 * look the same as another one after that, so a list can show them in full.
 */
export function lookAlikes(names: string[]): Set<string> {
  const byShort = new Map<string, Set<string>>();
  for (const name of names) {
    const short = phoneStem(name);
    byShort.set(short, (byShort.get(short) ?? new Set()).add(name));
  }
  return new Set(
    [...byShort.values()]
      .filter(({ size }) => size > 1)
      .flatMap((all) => [...all]),
  );
}
