import { citation, sourceLink, type Knowledge, type Result } from "./model";
const pin = {
  repo: "ThisisNikkk/KTPilot",
  branch: "sample",
  sha: "876f77489d48bc233b1a3fd59536b7feae63fc87",
};
const path = "fixtures/orders/pricing.py";
const common = { pin, path, status: "current" as const, publishedAt: 0 };
export const sample: Knowledge = {
  name: "Orders",
  pin,
  version: "sample",
  records: [
    {
      ...common,
      key: "coupon",
      feature: "Coupons",
      question: "Can I enable coupons?",
      line: 4,
      quote: "COUPONS_ENABLED = False",
      source: sourceLink(pin, path, 4),
      original: "Coupon enable karne se pehle QA se written approval lo.",
      fields: {
        decision:
          "Keep coupons disabled until written QA approval is received.",
        rationale: "The payment integration is on hold.",
        exceptions: "No exceptions are documented.",
        unknowns: "The release date is unknown.",
      },
    },
    {
      ...common,
      key: "rounding",
      feature: "Pricing",
      question: "Where is the final total rounded?",
      line: 13,
      quote: '    return (subtotal - discount).quantize(Decimal("0.01"))',
      source: sourceLink(pin, path, 13),
      original: "Round the final total to cents after the discount.",
      fields: {
        decision: "Round the final total to cents after applying the discount.",
        rationale:
          "The calculation keeps fractional cents until the final step.",
        exceptions: "No exception is documented.",
        unknowns: "The half-cent tie rule needs confirmation.",
      },
    },
  ],
};
export function offlineAnswer(question: string): Result {
  const q = question
    .trim()
    .toLowerCase()
    .replace(/[?!.]+$/, "");
  const record = sample.records.find(
    (r) => r.question.slice(0, -1).toLowerCase() === q,
  );
  return record
    ? { status: "answer", citations: [citation(record, "decision")] }
    : { status: "unknown", citations: [] };
}
