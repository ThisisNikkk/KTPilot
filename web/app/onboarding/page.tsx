import { EntryShell } from "../entry-shell";
import { Choices } from "./choices";
import { redirect } from "next/navigation";
import { loadProjects } from "../projects/store";
export const metadata = { title: "Choose a handover · KTPilot" };
export default async function Onboarding({
  searchParams,
}: {
  searchParams: Promise<{ choose?: string }>;
}) {
  if (
    (await searchParams).choose !== "1" &&
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    process.env.CLERK_SECRET_KEY
  ) {
    const data = await loadProjects();
    if (data.projects.length || data.drafts.length) redirect("/projects");
  }
  return (
    <EntryShell
      title={
        <>
          Welcome to <span>KTPilot.</span>
        </>
      }
      detail="Every handover has two sides. Choose where to start today. You can switch views in the workspace."
    >
      <Choices />
    </EntryShell>
  );
}
