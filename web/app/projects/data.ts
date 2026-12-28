import { z } from "zod";
export const roles = {
  transfer: "Transfer knowledge",
  receive: "Receive knowledge",
  manage: "Manage the handover",
};
export const fields = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(1500),
  role: z.enum(["transfer", "receive", "manage"]),
  domain: z.string().trim().max(100),
  notes: z.string().trim().max(3000),
});
export const pin = z.object({
  publicPreview: z.literal(true).optional(),
  repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/),
  branch: z.string().min(1),
  sha: z.string().regex(/^[0-9a-f]{40}$/),
});
export type Pin = z.infer<typeof pin>;
export const draft = fields.extend({ id: z.uuid(), pin: pin.optional() });
export type Draft = z.infer<typeof draft>;
