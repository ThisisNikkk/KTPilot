import { z } from "zod";
import { pin, type Pin } from "./data";

async function read(path: string) {
  const res = await fetch("https://api.github.com/repos/" + path, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (res.status === 404)
    throw Error(
      "Repository not found. Check the URL and make sure the repository is public.",
    );
  if ([403, 429].includes(res.status))
    throw Error("GitHub limited this request. Try again later.");
  if (!res.ok) throw Error("GitHub is unavailable. Try again.");
  return res;
}

export async function publicRevision(input: string, previous?: Pin) {
  const repo = input
    .trim()
    .replace(/^https:\/\/github\.com\//i, "")
    .replace(/\/$/, "")
    .replace(/\.git$/i, "");
  if (!/^[a-z0-9-]+\/[\w.-]+$/i.test(repo) || /^\.+$/.test(repo.split("/")[1]))
    throw Error("Enter a GitHub URL like https://github.com/owner/repository.");
  const metadata = z
    .object({
      full_name: z.string(),
      private: z.literal(false),
      default_branch: z.string(),
    })
    .parse(await (await read(repo)).json());
  if (metadata.full_name.toLowerCase() !== repo.toLowerCase())
    throw Error("Repository name changed. Use its current URL.");
  const branches = [];
  for (let page = 1; page <= 20; page++) {
    const response = await read(repo + "/branches?per_page=100&page=" + page);
    const rows = z
      .array(
        z.object({
          name: z.string(),
          commit: z.object({ sha: pin.shape.sha }),
        }),
      )
      .parse(await response.json());
    branches.push(...rows.map((b) => ({ name: b.name, sha: b.commit.sha })));
    if (!response.headers.get("link")?.includes('rel="next"')) break;
    if (page === 20) throw Error("Too many branches to preview.");
  }
  if (
    previous &&
    !branches.some((b) => b.name === previous.branch && b.sha === previous.sha)
  )
    throw Error(
      "Branch changed. Find the repository again to review the new commit.",
    );
  return { ...metadata, branches };
}
