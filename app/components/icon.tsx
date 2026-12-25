const paths = {
  arrowDown: "m6 9 6 6 6-6",
  arrowUp: "m6 15 6-6 6 6",
  check: "m5 12.5 4.5 4.5L19 7.5",
  close: "M6 6l12 12M18 6 6 18",
  device: "M7 3h10v18H7zM11 18h2M10 9.5l1.6 1.6L14.5 8",
  download: "M12 4v11m-5-5 5 5 5-5M5 20h14",
  minus: "M5 12h14",
  plus: "M12 5v14M5 12h14",
  switch: "M4 7h10v13H4zM14 11h6V4H9",
  turn: "M19 12a7 7 0 1 1-2.6-5.4M19 3v5h-5",
  file: "M6 3h8l5 5v13H6zM14 3v5h5",
  grip: "M5 8h14M5 12h14M5 16h14",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01",
  warning: "M12 4 2.8 20h18.4zM12 10v4.5M12 17.4v.1",
};

export type IconName = keyof typeof paths;

/** Always decorative: the text beside it carries the meaning. */
export function Icon({ name, small }: { name: IconName; small?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`${small ? "size-5" : "size-6"} shrink-0 fill-none stroke-current stroke-2`}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
