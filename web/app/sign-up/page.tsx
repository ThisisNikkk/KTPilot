import { Account } from "../account";
export const dynamic = "force-dynamic";
export const metadata = { title: "Create account · KTPilot" };
export default function Page() {
  return <Account register />;
}
