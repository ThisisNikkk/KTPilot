import { ClerkProvider, SignIn, UserButton } from "@clerk/nextjs";
import { LockKeyhole } from "lucide-react";
import { Session } from "./session";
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
          <a href="/">Explore sample</a>
        </div>
      </section>
    </div>
  );
}

const notices = {
  denied: [
    "No project access",
    "Ask your project owner to assign this Clerk account to a project.",
  ],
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
  searchParams: Promise<{ project?: string | string[] }>;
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
  const data = await readWorkspace((await searchParams).project);
  return (
    <ClerkProvider dynamic afterSignOutUrl="/">
      {data.status === "signed-out" ? (
        <div className="entry">
          <SignIn
            withSignUp
            signUpForceRedirectUrl="/workspace"
            routing="hash"
            forceRedirectUrl="/workspace"
          />
          <a href="/">Explore sample</a>
        </div>
      ) : data.status === "ready" ? (
        <Session owner={data.userId}>
          <Workspace key={data.project} live={data} account={<UserButton />} />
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
