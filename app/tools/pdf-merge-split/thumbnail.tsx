import { memo, useEffect, useRef, useState } from "react";

import { Icon } from "../../components/icon";
import type { Thumbnails } from "./thumbnails";

/** Both sides of the square around every page, so turning moves nothing else. */
const box = 88;

/**
 * One page, drawn when it comes near the screen. Far away it is taken out again,
 * because a phone cannot hold the pictures of hundreds of pages.
 */
export const Thumbnail = memo(function Thumbnail({
  thumbnails,
  file,
  page,
  width,
  height,
  turns,
}: {
  thumbnails: Thumbnails;
  file: File;
  page: number;
  width: number;
  height: number;
  turns: number;
}) {
  const place = useRef<HTMLSpanElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = place.current;
    if (!element) return;
    let drawing: AbortController | null = null;
    const observer = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        drawing?.abort();
        if (!isIntersecting) {
          element.replaceChildren();
          return;
        }
        const { signal } = (drawing = new AbortController());
        const size = box * Math.min(3, window.devicePixelRatio);
        thumbnails.draw(file, page, size, signal).then(
          (canvas) => {
            if (signal.aborted) return;
            canvas.className = "size-full";
            element.replaceChildren(canvas);
          },
          () => {
            if (!signal.aborted) setFailed(true);
          },
        );
      },
      { rootMargin: "50% 0px" },
    );
    observer.observe(element);
    return () => {
      drawing?.abort();
      observer.disconnect();
      element.replaceChildren();
    };
  }, [thumbnails, file, page]);

  const scale = box / Math.max(width, height);
  return (
    <span
      aria-hidden="true"
      data-thumbnail
      className="grid place-items-center text-line"
      style={{ width: box, height: box }}
    >
      <span
        className="relative grid place-items-center border-[1.5px] border-line bg-ground transition-transform"
        style={{
          width: width * scale,
          height: height * scale,
          transform: `rotate(${turns * 90}deg)`,
        }}
      >
        <span ref={place} className="absolute inset-0" />
        {failed && <Icon name="file" />}
      </span>
    </span>
  );
});
