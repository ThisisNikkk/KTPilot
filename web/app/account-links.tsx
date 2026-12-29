"use client";
import { createContext, useContext, type ReactNode } from "react";
import { useAuth, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const SignedIn = createContext<boolean | null>(false);
export function SiteSession({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  return (
    <SignedIn.Provider value={isLoaded ? !!isSignedIn : null}>
      {children}
    </SignedIn.Provider>
  );
}

export function AccountLinks({
  variant = "nav",
}: {
  variant?: "nav" | "hero" | "footer";
}) {
  const signedIn = useContext(SignedIn);
  if (signedIn === null) return null;
  const nav = variant === "nav";
  return (
    <>
      {nav && !signedIn && (
        <Link prefetch href="/sign-in">
          Sign in
        </Link>
      )}
      <Link
        prefetch={!signedIn}
        href={signedIn ? "/projects" : "/sign-up"}
        className={
          nav ? "action" : variant === "hero" ? "quiet" : "action signal"
        }
      >
        {signedIn ? "My Projects" : "Get started"}
        {variant !== "footer" && <ArrowUpRight size={nav ? 18 : 17} />}
      </Link>
      {nav && signedIn && <UserButton />}
    </>
  );
}
