import { useCallback } from "react";

/** Shows a picture that a tool made, and gives its memory back afterwards. */
export function BlobImage({
  blob,
  ...props
}: { blob: Blob } & Omit<React.ComponentProps<"img">, "src" | "ref">) {
  const show = useCallback(
    (image: HTMLImageElement | null) => {
      if (!image) return;
      const url = URL.createObjectURL(blob);
      image.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [blob],
  );
  return <img {...props} ref={show} />;
}
