import { EntryShell } from "../entry-shell";
import { Tour } from "./tour";
import { redirect } from "next/navigation";
import { loadProjects } from "../projects/store";
export const metadata = { title: "Get started · KTPilot" };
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
      detail="Keep the reasoning behind your code close to the files it explains."
    >
      <Tour />
    </EntryShell>
  );
}
