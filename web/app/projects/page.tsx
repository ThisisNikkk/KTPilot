import { ClerkProvider, UserButton } from "@clerk/nextjs";
import { Session } from "../workspace/session";
import { loadProjects } from "./store";
import { listInterviews } from "./interview/server";
import Dashboard from "./dashboard";
import "@fontsource-variable/host-grotesk";
import "@fontsource-variable/geist-mono";
import "./projects.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your projects · KTPilot" };
export default async function Projects() {
  if (
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    process.env.CLERK_SECRET_KEY
  ) {
    const data = await loadProjects();
    if (data.owner)
      return (
        <ClerkProvider dynamic afterSignOutUrl="/">
          <Session owner={data.owner}>
            <Dashboard
              owner={data.owner}
              initial={data.drafts}
              interviews={await listInterviews()}
              projects={data.projects}
              account={<UserButton />}
            />
          </Session>
        </ClerkProvider>
      );
  }
  return <Dashboard />;
}
