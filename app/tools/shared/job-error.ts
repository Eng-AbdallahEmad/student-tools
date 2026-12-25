/**
 * Why a job stopped. The page has a message for each code.
 * unsupported: the browser is too old. load: the worker did not arrive.
 * decoder: the extra part for HEIC photos did not arrive. Others still work.
 * unreadable: the file is no longer there. damaged: its content is wrong.
 * stuck: nothing happened for too long. failed: everything else.
 */
export type JobErrorCode =
  | "unsupported"
  | "unreadable"
  | "damaged"
  | "load"
  | "decoder"
  | "stuck"
  | "failed";

export class JobError extends Error {
  readonly code: JobErrorCode;

  constructor(code: JobErrorCode) {
    super(code);
    this.name = "JobError";
    this.code = code;
  }
}
