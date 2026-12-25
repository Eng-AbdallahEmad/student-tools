import { memo, useEffect, useRef, useState } from "react";

import { Icon } from "../../components/icon";
import { useNearScreen } from "../shared/near-screen";
import { pictureBox, PictureBox } from "../shared/picture-box";
import type { Thumbnails } from "./thumbnails";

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
  const [box, near] = useNearScreen<HTMLSpanElement>();
  const place = useRef<HTMLSpanElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = place.current;
    if (!near || !element) return;
    const drawing = new AbortController();
    const { signal } = drawing;
    const size = pictureBox * Math.min(3, window.devicePixelRatio);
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
    return () => {
      drawing.abort();
      element.replaceChildren();
    };
  }, [near, thumbnails, file, page]);

  return (
    <PictureBox boxRef={box} width={width} height={height} turns={turns}>
      <span ref={place} className="absolute inset-0" />
      {failed && <Icon name="file" />}
    </PictureBox>
  );
});
