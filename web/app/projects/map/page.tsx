import { ClerkProvider } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { Session } from "../../workspace/session";
import Explorer from "./explorer";
import "./map.css";
export const metadata = {
  title: "Feature map · KTPilot",
  referrer: "no-referrer" as const,
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; version?: string }>;
}) {
  const { id, version } = await searchParams;
  const modern = version !== "1";
  if (
    process.env.CLERK_SECRET_KEY &&
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  ) {
    const { userId } = await auth();
    if (!userId) return <a href="/sign-in">Sign in to view this project</a>;
    return (
      <ClerkProvider dynamic>
        <Session owner={userId}>
          <Explorer modern={modern} key={id} id={id ?? ""} />
        </Session>
      </ClerkProvider>
    );
  }
  return <Explorer modern={modern} key={id} id={id ?? ""} />;
}
