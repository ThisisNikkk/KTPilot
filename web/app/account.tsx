import { ClerkProvider, ClerkFailed, SignIn, SignUp } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { EntryShell } from "./entry-shell";

export const accountTheme = {
  variables: {
    colorPrimary: "#191919",
    borderRadius: "6px",
    fontFamily: "'Host Grotesk Variable', sans-serif",
  },
  elements: {
    cardBox: { boxShadow: "none", border: "1px solid #dedede" },
    formButtonPrimary: {
      background: "#ff5c00",
      color: "#111",
      boxShadow: "none",
    },
  },
} as const;

export async function Account({ register }: { register: boolean }) {
  const enabled = !!(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    process.env.CLERK_SECRET_KEY
  );
  if (enabled && (await auth()).userId) redirect("/onboarding");
  return (
    <EntryShell
      title={
        register ? (
          <>
            Start your first <span>handover.</span>
          </>
        ) : (
          <>
            Welcome <span>back.</span>
          </>
        )
      }
      detail={
        register
          ? "Create an account to share project knowledge or pick up a handover. A project owner grants access separately."
          : "Sign in to review your project’s decisions and pick up the questions your team left open."
      }
    >
      {enabled ? (
        <ClerkProvider
          dynamic
          signInUrl="/sign-in"
          signUpUrl="/sign-up"
          appearance={accountTheme}
        >
          <ClerkFailed>
            <div className="noAccount" role="alert">
              <h2>Account service unavailable</h2>
              <p>Check your connection and reload the page to try again.</p>
            </div>
          </ClerkFailed>
          {register ? (
            <SignUp
              routing="hash"
              forceRedirectUrl="/onboarding"
              signInForceRedirectUrl="/onboarding"
            />
          ) : (
            <SignIn
              routing="hash"
              forceRedirectUrl="/onboarding"
              signUpForceRedirectUrl="/onboarding"
            />
          )}
        </ClerkProvider>
      ) : (
        <div className="noAccount">
          <h2>
            {register
              ? "Account setup is unavailable"
              : "Sign-in is unavailable"}
          </h2>
          <p>
            This preview has no account service connected. You can still try
            both sides of a handover with fictional projects.
          </p>
          <a href={register ? "/sign-in" : "/sign-up"}>
            {register ? "Sign in" : "Create account"}
          </a>
        </div>
      )}
    </EntryShell>
  );
}
