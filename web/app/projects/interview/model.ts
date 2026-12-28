import type { Pin } from "../data";
import type { Question } from "../analysis";
export type Answer = { text: string; skipped: boolean };
export type Fields = {
  decision: string;
  rationale: string;
  exceptions: string;
  unknowns: string;
};
export type ReviewDraft = {
  key: string;
  index: number;
  fields: Fields;
  original: string;
  status: "draft" | "approved" | "published";
  requiresDeveloper?: boolean;
};
export type Publication = ReviewDraft & {
  question: Question;
  pin: Pin;
  publishedAt: number;
};
export type Interview = {
  reviews?: ReviewDraft[];
  publications?: Publication[];
  canReview?: boolean;
  developerAnswers?: boolean[];
  id: string;
  name: string;
  pin: Pin;
  questions: Question[];
  answers: Answer[];
  index: number;
  version: number;
  owner: boolean;
  invitation?: { expires: number; accepted: boolean };
};
export type Summary = Pick<Interview, "id" | "name" | "owner"> & {
  progress: string;
  sha: string;
  waiting: boolean;
};
export function progress(answers: Answer[]) {
  const answered = answers.filter((a) => a.text.trim()).length;
  const skipped = answers.filter((a) => a.skipped).length;
  return (
    answered +
    " answered · " +
    skipped +
    " skipped · " +
    (answers.length - answered - skipped) +
    " open"
  );
}
export async function requestInterview(body: object): Promise<Interview> {
  const response = await fetch("/projects/interview/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.ok)
    throw Error(
      response.status === 429
        ? "Groq is busy or the account limit was reached. Try again later."
        : response.status === 422
          ? "Check for sensitive content or oversized answers before generating drafts."
          : response.status === 502
            ? "Groq returned incomplete or invalid drafts. Nothing was saved."
            : response.status === 503
              ? "Service unavailable. Check configuration or retry. Saved approvals are retained."
              : response.status === 409
                ? "Another change was saved. Copy your unsaved text before reloading."
                : response.status === 403
                  ? "Access unavailable. Check the invitation, account and pinned revision."
                  : response.status === 401
                    ? "Sign in and reopen the interview link."
                    : "Could not save or load the interview. Check your connection and try again.",
    );
  return response.json();
}
