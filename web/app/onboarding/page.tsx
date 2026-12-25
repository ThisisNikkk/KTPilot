import { EntryShell } from "../entry-shell";
import { Choices } from "./choices";
export const metadata = { title: "Choose a handover · KTPilot" };
export default function Onboarding() {
  return (
    <EntryShell
      title={
        <>
          Welcome to <span>KTPilot.</span>
        </>
      }
      detail="Every handover has two sides. Choose where to start today. You can switch views in the workspace."
    >
      <Choices />
    </EntryShell>
  );
}
