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
export const draft = fields.extend({ id: z.uuid() });
export type Draft = z.infer<typeof draft>;
