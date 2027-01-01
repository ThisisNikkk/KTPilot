import { ClerkProvider, ClerkFailed, SignIn, SignUp } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Brand } from "./brand";
import { FlightArt } from "./entry-shell";
import "./account.css";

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
    <div className="accountPage">
      <div className="accountFrame">
        <header>
          <Brand className="flightBrand" homeLink={Link} />
          <Link className="accountBack" href="/">
            <ArrowLeft size={18} aria-hidden /> Back to home
          </Link>
        </header>
        <main>
          <div className="accountIntro">
            <div>
              <h1>
                {register ? (
                  <>
                    Create your <span>account.</span>
                  </>
                ) : (
                  <>
                    Welcome <span>back.</span>
                  </>
                )}
              </h1>
              <p>
                {register
                  ? "Save the reasoning behind your code for your team and its coding agents."
                  : "Return to your projects and see why the code works the way it does."}
              </p>
            </div>
            <FlightArt />
          </div>
          <div className="accountPanel">
            {enabled ? (
              <ClerkProvider
                dynamic
                signInUrl="/sign-in"
                signUpUrl="/sign-up"
                appearance={{
                  ...accountTheme,
                  elements: {
                    ...accountTheme.elements,
                    rootBox: { width: "100%", maxWidth: "26rem" },
                    cardBox: {
                      width: "100%",
                      boxShadow: "none",
                      borderRadius: "8px",
                    },
                    formFieldInput: { minHeight: "44px", fontSize: "1rem" },
                    formButtonPrimary: {
                      ...accountTheme.elements.formButtonPrimary,
                      minHeight: "46px",
                      fontWeight: 600,
                    },
                    socialButtonsBlockButton: { minHeight: "44px" },
                  },
                }}
              >
                <ClerkFailed>
                  <div className="accountNotice" role="alert">
                    <h2>Account service unavailable</h2>
                    <p>
                      Check your connection and reload the page to try again.
                    </p>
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
              <div className="accountNotice">
                <h2>
                  {register
                    ? "Account setup is unavailable"
                    : "Sign-in is unavailable"}
                </h2>
                <p>
                  Accounts are offline in this preview. Explore a fictional
                  checkout project without signing in.
                </p>
                <Link className="accountSample" href="/demo">
                  Explore sample project
                </Link>
                <Link href={register ? "/sign-in" : "/sign-up"}>
                  {register ? "Sign in" : "Create account"}
                </Link>
              </div>
            )}
            {register && (
              <p className="accountNote">
                Project owners grant access to existing projects separately.
              </p>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
