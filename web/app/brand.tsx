import type Link from "next/link";
export function SkipLink() {
  return (
    <a className="skipContent" href="#content">
      Skip to content
    </a>
  );
}

export function Brand({
  className,
  homeLink: Home = "a",
}: {
  className: string;
  homeLink?: typeof Link | "a";
}) {
  return (
    <Home className={className} href="/" aria-label="KTPilot home">
      <svg viewBox="0 0 36 36" width="35" height="35" aria-hidden>
        <path fill="#FF5C00" d="M2 15 33 3 21 34 15 22Z" />
        <path fill="#FFAA73" d="M2 15 33 3 13 19Z" />
        <path fill="#C43F00" d="m13 19 20-16-18 19-3 7Z" />
      </svg>
      KTPilot
    </Home>
  );
}
