"use server";
import { revalidatePath } from "next/cache";
import { saveDraft, deleteDraft } from "./store";
export async function persist(owner: string, input: unknown) {
  return saveDraft(owner, input);
}

export async function removeProject(owner: string, id: string) {
  await deleteDraft(owner, id);
  revalidatePath("/projects");
}
