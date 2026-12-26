import Workspace from "../workspace";
export default async function Demo({
  searchParams,
}: {
  searchParams: Promise<{
    intent?: string | string[];
    project?: string | string[];
  }>;
}) {
  const { intent, project } = await searchParams;
  return (
    <Workspace
      intent={intent}
      sampleProject={project === "reports" ? "reports" : "orders"}
    />
  );
}
