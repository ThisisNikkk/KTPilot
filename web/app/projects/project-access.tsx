import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Brand } from "../brand";
import "@fontsource-variable/host-grotesk";
import "./project-access.css";

function LockedRoute() {
  return (
    <svg className="lockedRoute" viewBox="0 0 500 430" aria-hidden="true">
      <defs>
        <pattern
          id="accessDots"
          width="17"
          height="17"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1" fill="#494949" />
        </pattern>
      </defs>
      <rect width="500" height="430" fill="url(#accessDots)" />
      <g stroke="#464646" fill="none">
        <circle cx="250" cy="215" r="173" />
        <circle cx="250" cy="215" r="145" strokeDasharray="2 8" />
        <path d="M250 0V430M0 215H500M239 42h22M239 388h22M77 204v22M423 204v22" />
      </g>
      <path
        d="M0 352C89 352 126 288 79 277S32 349 134 292L203 252"
        stroke="#ff7124"
        strokeWidth="2"
        strokeDasharray="5 7"
        fill="none"
      />
      <g className="accessLock">
        <path
          d="M190 215V150a60 60 0 0 1 120 0v65"
          stroke="#aaa"
          strokeWidth="22"
          fill="none"
        />
        <path
          d="M185 215V150a60 60 0 0 1 120 0v65"
          stroke="#fafafa"
          strokeWidth="12"
          fill="none"
        />
        <path d="M141 192l26-14h192l-26 14Z" fill="#ffaa73" />
        <path d="M333 192l26-14v130l-26 14Z" fill="#c43f00" />
        <path d="M141 192h192v130H141Z" fill="#ff5c00" />
        <path d="M141 192l192 130H141Z" fill="#ff711c" />
        <path d="M230 257a17 17 0 1 1 14 0l5 27h-24Z" fill="#101010" />
      </g>
    </svg>
  );
}

export function ProjectAccess({
  signedOut = false,
  account,
}: {
  signedOut?: boolean;
  account?: ReactNode;
}) {
  return (
    <div className="projectAccess">
      <div className="accessFrame">
        <header>
          <Brand className="accessBrand" />
          {account}
        </header>
        <main>
          <div className="accessCopy">
            <div role="alert">
              <small>
                {signedOut ? "Private project" : "403 · No project access"}
              </small>
              <h1>
                {signedOut ? "Sign in required" : "Access denied"}
                <span aria-hidden>.</span>
              </h1>
              <p>
                {signedOut
                  ? "Sign in with the account that has access, then reopen your project link."
                  : "You don’t have access to this project. Check which account you’re using or ask the project owner for access."}
              </p>
            </div>
            <div className="accessActions">
              {signedOut && (
                <a className="accessPrimary" href="/sign-in">
                  Sign in <ArrowRight size={18} aria-hidden />
                </a>
              )}
              <a
                className={signedOut ? undefined : "accessPrimary"}
                href="/projects"
              >
                <ArrowLeft size={19} aria-hidden /> Back to My Projects
              </a>
            </div>
          </div>
          <LockedRoute />
        </main>
      </div>
    </div>
  );
}
