import type { ReactNode, Ref } from "react";

/** Both sides, in CSS pixels, of the square around a small picture. */
export const pictureBox = 88;

/**
 * A page or an image in a list, with its own proportions. It always lies in a
 * square, so turning it moves nothing else.
 */
export function PictureBox({
  boxRef,
  width,
  height,
  turns,
  children,
}: {
  boxRef?: Ref<HTMLSpanElement>;
  width: number;
  height: number;
  /** Quarter turns to the right. */
  turns: number;
  children: ReactNode;
}) {
  const scale = pictureBox / Math.max(width, height);
  return (
    <span
      ref={boxRef}
      aria-hidden="true"
      data-thumbnail
      className="grid place-items-center text-line"
      style={{ width: pictureBox, height: pictureBox }}
    >
      <span
        className="relative grid place-items-center border-[1.5px] border-line bg-ground transition-transform"
        style={{
          width: width * scale,
          height: height * scale,
          transform: `rotate(${turns * 90}deg)`,
        }}
      >
        {children}
      </span>
    </span>
  );
}
