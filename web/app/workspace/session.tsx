"use client";
import { useAuth } from "@clerk/nextjs";
export function Session({
  owner,
  children,
}: {
  owner: string;
  children: React.ReactNode;
}) {
  const { isLoaded, userId } = useAuth();
  if (!isLoaded)
    return (
      <div className="entry" role="status">
        Checking your session…
      </div>
    );
  if (userId !== owner)
    return (
      <div className="entry">
        <section>
          <h1>Session changed</h1>
          <p>Reload to see the projects available to your current account.</p>
          <a href="/workspace">Reload workspace</a>
        </section>
      </div>
    );
  return children;
}
