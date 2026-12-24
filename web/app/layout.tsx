import type { ReactNode } from "react";
import "@fontsource-variable/geist";
import "./styles.css";
export const metadata = {
  title: "KTPilot · Feature explorer",
  description: "Trace a checkout through code and handover decisions.",
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
