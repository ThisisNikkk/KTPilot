import { Account } from "../account";
export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in · KTPilot" };
export default function Page() {
  return <Account register={false} />;
}
