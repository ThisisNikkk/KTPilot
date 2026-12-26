"use server";
import { saveDraft } from "./store";
export async function persist(owner: string, input: unknown) {
  return saveDraft(owner, input);
}
