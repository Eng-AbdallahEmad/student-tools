/** Leads to the license notice of a package that a tool uses. */
export function LicenseLink({ file, label }: { file: string; label: string }) {
  return (
    <a
      href={`/licenses/${file}.txt`}
      className="inline-flex min-h-11 items-center font-bold text-line underline underline-offset-6 hover:text-action-strong hover:decoration-2"
    >
      {label}
    </a>
  );
}
