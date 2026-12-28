import { ClerkProvider } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { Session } from "../../workspace/session";
import Workspace from "./workspace";
import "@fontsource-variable/host-grotesk";
import "../projects.css";
import "./knowledge.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Published knowledge · KTPilot",
  referrer: "no-referrer" as const,
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    sample?: string;
    project?: string;
    interview?: string;
  }>;
}) {
  const { sample, project, interview } = await searchParams;
  if (sample === "orders") return <Workspace />;
  const scope =
    typeof project === "string" && !interview
      ? { project }
      : typeof interview === "string" && !project
        ? { interview }
        : null;
  if (
    scope &&
    process.env.CLERK_SECRET_KEY &&
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  ) {
    const { userId } = await auth();
    if (userId)
      return (
        <ClerkProvider dynamic>
          <Session owner={userId}>
            <Workspace key={JSON.stringify(scope)} scope={scope} />
          </Session>
        </ClerkProvider>
      );
  }
  return (
    <main className="projectsPage knowledge">
      <h1>Published knowledge</h1>
      <p>Sign in with an authorized account and reopen the project.</p>
      <a href="/sign-in">Sign in</a> · <a href="/projects">Your projects</a>
    </main>
  );
}
