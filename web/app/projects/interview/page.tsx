import { ClerkProvider } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { Session } from "../../workspace/session";
import InterviewRoom from "./room";
import { ProjectAccess } from "../project-access";
import "@fontsource-variable/host-grotesk";
import "../projects.css";
import "./room.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Handover questions · KTPilot",
  referrer: "no-referrer" as const,
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ sample?: string; id?: string; join?: string }>;
}) {
  const { sample, id, join } = await searchParams;
  if (sample === "orders") return <InterviewRoom />;
  if (
    id &&
    typeof id === "string" &&
    process.env.CLERK_SECRET_KEY &&
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  ) {
    const { userId } = await auth();
    if (userId)
      return (
        <ClerkProvider dynamic>
          <Session owner={userId}>
            <InterviewRoom
              key={JSON.stringify([id, join])}
              id={id}
              join={join === "1"}
            />
          </Session>
        </ClerkProvider>
      );
  }
  return <ProjectAccess signedOut />;
}
