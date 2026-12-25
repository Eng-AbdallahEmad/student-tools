import { useEffect, useState } from "react";

import { Button } from "../../../components/button";
import { formatBytes } from "../../../site/format-bytes";
import { checkImage } from "../../shared/image-info";
import { JobError } from "../../shared/job-error";
import { runCompress } from "../run";
import {
  addRun,
  afterReload,
  emptyRecord,
  nextStep,
  runsPerStep,
  slowestRun,
  suggestedLimit,
  type LimitStep,
  type TestRecord,
} from "./limit-steps";

// The phone test of README.md. Preview build only, for us and not for students,
// so its text is not translated. The page opens over plain HTTP, so it must not
// use anything that needs HTTPS. The images come from the computer.

const folder = "/limit-images/";
const storageKey = "limit-test";

function load(): TestRecord {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? (JSON.parse(saved) as TestRecord) : emptyRecord;
  } catch {
    return emptyRecord;
  }
}

/** Saved before the work, because after a crash it is too late. */
function save(record: TestRecord) {
  localStorage.setItem(storageKey, JSON.stringify(record));
}

type Status = "loading" | "no-images" | "waiting" | "running" | "offline";

/** Runs one step once. Null when the screen went off, because that is unfair. */
async function timeStep(file: Blob): Promise<number | null> {
  let hidden = document.hidden;
  const watch = () => (hidden ||= document.hidden);
  document.addEventListener("visibilitychange", watch);
  try {
    const check = await checkImage(file);
    if (!check.ok) throw new JobError("failed");
    const start = performance.now();
    await runCompress({
      file,
      info: check.info,
      goal: { by: "size", bytes: 500_000 },
    });
    return hidden ? null : (performance.now() - start) / 1000;
  } catch (error) {
    if (hidden) return null;
    throw error;
  } finally {
    document.removeEventListener("visibilitychange", watch);
  }
}

export function LimitTest() {
  const [steps, setSteps] = useState<LimitStep[]>([]);
  const [record, setRecord] = useState(emptyRecord);
  const [status, setStatus] = useState<Status>("loading");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    const prepare = async () => {
      const saved = afterReload(load());
      save(saved);
      setRecord(saved);
      setPhone(navigator.userAgent);
      const response = await fetch(`${folder}images.json`);
      if (!response.ok) throw new Error("no images");
      setSteps((await response.json()) as LimitStep[]);
      setStatus("waiting");
    };
    prepare().catch(() => setStatus("no-images"));
  }, []);

  async function start() {
    setStatus("running");
    let now = record;
    const keep = (next: TestRecord) => {
      now = next;
      save(next);
      setRecord(next);
    };
    for (;;) {
      const step = nextStep(steps, now);
      if (!step) break;
      let file: Blob;
      try {
        const response = await fetch(folder + step.file);
        if (!response.ok) throw new Error("missing image");
        file = await response.blob();
      } catch {
        // The Wi-Fi failed, not the phone.
        setStatus("offline");
        return;
      }
      while (now.results[step.file] === undefined) {
        keep({ ...now, running: step.file });
        try {
          const seconds = await timeStep(file);
          keep(
            seconds === null
              ? { ...now, running: null }
              : addRun(now, step.file, seconds),
          );
        } catch (error) {
          const reason = error instanceof JobError ? error.code : "failed";
          keep({
            ...now,
            running: null,
            results: { ...now.results, [step.file]: reason },
          });
        }
      }
    }
    setStatus("waiting");
  }

  const next = nextStep(steps, record);
  const started = Object.keys(record.times).length > 0 || next !== steps[0];
  const pixelLimit = suggestedLimit(steps, record, "pixels");
  const byteLimit = suggestedLimit(steps, record, "bytes");
  const finished = steps.length > 0 && next === null;

  return (
    <div dir="ltr" lang="en" className="grid gap-4 px-3.5 py-4 desk:px-7">
      <h1 className="heading text-head">Phone limit test</h1>
      <p>
        Each step runs {runsPerStep} times. A run may take up to {slowestRun}{" "}
        seconds. Keep the screen on and this page open.
      </p>
      <p>
        If the page crashes, open it again and press Continue. The step that
        crashed is remembered.
      </p>

      <div role="status" className="font-bold">
        {status === "loading" && "Loading…"}
        {status === "no-images" &&
          "There are no test images. Run: npm run phone-test"}
        {status === "offline" &&
          "The computer did not answer. Check the Wi-Fi and press Continue."}
        {status === "running" && `Testing ${next?.label ?? ""}…`}
        {finished && status === "waiting" && (
          <>
            Finished. Send a screenshot of this page.
            <br />
            Pixels: {pixelLimit?.label ?? "too low, ask first"}
            <br />
            File size: {byteLimit?.label ?? "too low, ask first"}
          </>
        )}
      </div>

      {(status === "waiting" || status === "offline") && !finished && (
        <Button onClick={() => void start()}>
          {started ? "Continue" : "Start"}
        </Button>
      )}

      <table className="w-full border-collapse text-note">
        <thead>
          <tr className="bg-tint text-start">
            {["Step", "Image", "Seconds", "Result"].map((title) => (
              <th key={title} className="p-1.5 text-start">
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {steps.map((step) => (
            <tr key={step.file} className="border-b-[1.5px] border-line">
              <td className="p-1.5 font-bold">{step.label}</td>
              <td className="p-1.5">
                {(step.pixels / 1e6).toFixed(0)} MP, {formatBytes(step.bytes)}
              </td>
              <td className="p-1.5">
                {record.times[step.file]
                  ?.map((seconds) => seconds.toFixed(1))
                  .join(" / ")}
              </td>
              <td className="p-1.5 font-bold">
                {record.results[step.file] ??
                  (finished ? "not needed" : "")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-note text-ink-quiet">{phone}</p>

      {started && status !== "running" && (
        <Button
          variant="secondary"
          onClick={() => {
            save(emptyRecord);
            setRecord(emptyRecord);
          }}
        >
          Delete these results and start again
        </Button>
      )}
    </div>
  );
}
