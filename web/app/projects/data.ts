import { z } from "zod";
export const fields = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(1500),
});
export const pin = z.object({
  publicPreview: z.literal(true).optional(),
  repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/),
  branch: z.string().min(1),
  sha: z.string().regex(/^[0-9a-f]{40}$/),
});
export type Pin = z.infer<typeof pin>;
export const draft = fields.extend({
  id: z.uuid(),
  pin: pin.optional(),
  // Preserve earlier drafts without collecting these fields on new projects.
  domain: z.string().max(100).optional(),
  notes: z.string().max(3000).optional(),
});
export type Draft = z.infer<typeof draft>;
