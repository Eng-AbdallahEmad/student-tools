import {
  useEffect,
  useEffectEvent,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";

import { Icon, type IconName } from "./icon";

type Variant = "primary" | "secondary" | "caution" | "row";

const shape =
  "flex items-center justify-center gap-2.5 rounded-full text-center font-bold cursor-pointer touch-manipulation " +
  "transition-[background-color,transform] active:scale-[0.985] motion-reduce:active:scale-100";

const variants: Record<Variant, string> = {
  // The clear border becomes visible in high-contrast mode, where fills are lost.
  primary:
    "border-2 border-transparent min-h-14 px-4 py-1.5 text-lead bg-action text-on-action hover:bg-action-strong desk:min-w-65",
  secondary:
    "min-h-12 px-5 py-2 border-2 border-line bg-ground hover:bg-tint desk:min-h-14 desk:px-7",
  // For actions with a cost the student has to accept, never the main action.
  caution:
    "min-h-12 px-5 py-2 border-2 border-warning bg-ground text-warning hover:bg-warning-tint desk:min-h-14 desk:px-7",
  // Repeated in every row of a list, so it has no outline until it is used.
  row: "min-h-11 px-3 border-2 border-transparent text-line hover:bg-tint",
};

interface Look {
  variant?: Variant;
  icon?: IconName;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  icon,
  children,
  ...props
}: Look & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className">) {
  return (
    <button
      type="button"
      {...props}
      className={`${shape} ${variants[variant]}`}
    >
      {icon && <Icon name={icon} small={variant === "row"} />}
      <span className="min-w-0">{children}</span>
    </button>
  );
}

/** For the few actions that everybody knows by their sign. */
export function IconButton({
  icon,
  label,
  ...props
}: {
  icon: IconName;
  label: string;
} & Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "className" | "aria-label" | "title"
>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={`${shape} size-11 shrink-0 border-2 border-transparent text-line hover:bg-tint disabled:cursor-default disabled:text-ink-quiet disabled:opacity-60 disabled:hover:bg-transparent`}
    >
      <Icon name={icon} />
    </button>
  );
}

/** Reads the chosen files and clears the input, so each choice counts once. */
function takeFiles(input: HTMLInputElement): File[] {
  const files = [...(input.files ?? [])];
  // Without this, choosing the same file again does nothing.
  if (files.length > 0) input.value = "";
  return files;
}

/** Looks like a button, but is the browser's own file input. */
export function FileButton({
  variant = "primary",
  icon,
  children,
  accept,
  multiple,
  onFiles,
}: Look & {
  accept: string;
  multiple?: boolean;
  onFiles?: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const report = (element: HTMLInputElement) => {
    const files = takeFiles(element);
    if (files.length > 0) onFiles?.(files);
  };

  // The input works before the scripts load, but React does not hear about a
  // file chosen that early.
  const reportEarlyChoice = useEffectEvent(() => {
    if (input.current) report(input.current);
  });
  useEffect(() => reportEarlyChoice(), []);

  return (
    <label
      className={`${shape} ${variants[variant]} relative has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink`}
    >
      {icon && <Icon name={icon} />}
      <span className="min-w-0">{children}</span>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
        onChange={(event) => report(event.currentTarget)}
      />
    </label>
  );
}

/** Stacked on phones, side by side on wide screens. */
export function Actions({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5 desk:flex desk:flex-wrap desk:items-center desk:gap-4">
      {children}
    </div>
  );
}
