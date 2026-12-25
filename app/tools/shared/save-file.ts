/** Saves a file that the browser made. Nothing goes over the network. */
export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // Some browsers read the file only after the student confirms the download.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
