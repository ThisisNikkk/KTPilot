import { ClerkProvider } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { Session } from "../../workspace/session";
import Explorer from "./explorer";
import { ProjectAccess } from "../project-access";
import "./map.css";
export const metadata = {
  title: "Feature map · KTPilot",
  referrer: "no-referrer" as const,
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; version?: string; view?: string }>;
}) {
  const { id, version, view } = await searchParams;
  const modern = version !== "1";
  if (
    process.env.CLERK_SECRET_KEY &&
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  ) {
    const { userId } = await auth();
    if (!userId) return <ProjectAccess signedOut />;
    return (
      <ClerkProvider dynamic>
        <Session owner={userId}>
          <Explorer
            questionsOnly={view === "questions"}
            modern={modern}
            key={id + ":" + view}
            id={id ?? ""}
          />
        </Session>
      </ClerkProvider>
    );
  }
  return (
    <Explorer
      questionsOnly={view === "questions"}
      modern={modern}
      key={id + ":" + view}
      id={id ?? ""}
    />
  );
}
