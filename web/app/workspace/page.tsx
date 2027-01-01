import { ClerkProvider, SignIn, UserButton } from "@clerk/nextjs";
import { LockKeyhole } from "lucide-react";
import { Session } from "./session";
import { accountTheme } from "../account";
import { EntryShell } from "../entry-shell";
import { ProjectAccess } from "../projects/project-access";
import Workspace from "../workspace";
import { readWorkspace } from "../server/workspace";

export const dynamic = "force-dynamic";

function Notice({
  title,
  detail,
  account = false,
}: {
  title: string;
  detail: string;
  account?: boolean;
}) {
  return (
    <div className="entry">
      <section>
        <div className="row">
          <LockKeyhole size={19} />
          KTPilot {account && <UserButton />}
        </div>
        <h1>{title}</h1>
        <p>{detail}</p>
        <div className="row">
          {account && <a href="/workspace">Try again</a>}
          <a href="/demo">Explore sample</a>
        </div>
      </section>
    </div>
  );
}

const notices = {
  review: [
    "Handover needs review",
    "The current evidence could not be verified. No decisions are shown.",
  ],
  expired: [
    "Project access expired",
    "Ask the project owner to renew the read grant.",
  ],
  unavailable: [
    "Workspace unavailable",
    "Check the context service and project settings, then try again.",
  ],
} as const;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    project?: string | string[];
    intent?: string | string[];
  }>;
}) {
  if (
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
    !process.env.CLERK_SECRET_KEY
  )
    return (
      <Notice
        title="Clerk is not configured"
        detail="Set up the Clerk keys to sign in. The sample is available without an account."
      />
    );
  const { project, intent } = await searchParams;
  const data = await readWorkspace(project);
  const query =
    intent === "transfer" || intent === "receive" ? "?intent=" + intent : "";
  const destination = "/workspace" + query;
  return (
    <ClerkProvider dynamic afterSignOutUrl="/" appearance={accountTheme}>
      {data.status === "signed-out" ? (
        <EntryShell
          title={
            <>
              Your private <span>workspace.</span>
            </>
          }
          detail="Sign in with the account your project owner approved. You can also explore a fictional project without signing in."
        >
          <SignIn
            withSignUp
            signUpForceRedirectUrl={destination}
            routing="hash"
            forceRedirectUrl={destination}
          />
          <a className="previewLink" href={"/demo" + query}>
            Explore sample
          </a>
        </EntryShell>
      ) : data.status === "denied" ? (
        <ProjectAccess account={<UserButton />} />
      ) : data.status === "ready" ? (
        <Session owner={data.userId}>
          <Workspace
            key={data.project}
            intent={intent}
            live={data}
            account={<UserButton />}
          />
        </Session>
      ) : (
        <Notice
          title={notices[data.status][0]}
          detail={notices[data.status][1]}
          account
        />
      )}
    </ClerkProvider>
  );
}
