import Workspace from "../workspace";

export default async function Demo({
  searchParams,
}: {
  searchParams: Promise<{ intent?: string | string[] }>;
}) {
  return <Workspace intent={(await searchParams).intent} />;
}
