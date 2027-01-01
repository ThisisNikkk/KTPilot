import { auth } from "@clerk/nextjs/server";
import { randomBytes, createHash } from "node:crypto";
import { z } from "zod";
import { attachVerifiedPin, loadProjects, saveObservation } from "../store";
import { loadKnowledge } from "../knowledge/server";
import { pin, type Pin } from "../data";
import { publicRevision } from "../publicRepo";
import { understand, generateQuestions } from "../ai";
import { tree, classify, allowed } from "../policy";

import { clearGrant, saveGrant, readGrant } from "./grants";
const random = () => randomBytes(32).toString("base64url");
const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
function config() {
  const {
    GITHUB_APP_CLIENT_ID: client_id,
    GITHUB_APP_CLIENT_SECRET: client_secret,
    GITHUB_APP_SLUG: slug,
    GITHUB_APP_ORIGIN: origin,
  } = process.env;
  if (
    !client_id ||
    !client_secret ||
    !slug ||
    !origin ||
    (!/^https:\/\//.test(origin) && !/^http:\/\/localhost:\d+$/.test(origin))
  )
    return;
  return {
    client_id,
    client_secret,
    origin,
    slug,
    redirect_uri: origin + "/projects/github",
  };
}
async function session() {
  if (
    !process.env.CLERK_SECRET_KEY ||
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  )
    return;
  const { userId, sessionId } = await auth();
  if (!userId || !sessionId) return;
  const key = JSON.stringify([userId, sessionId]);
  return { key, userId };
}
async function owns(user: string, id: string) {
  const data = await loadProjects();
  return data.owner === user && data.drafts.some((d) => d.id === id);
}
export async function GET(request: Request) {
  const app = config(),
    user = await session();
  if (!app || !user)
    return new Response(null, {
      status: 302,
      headers: {
        Location: user ? "/projects" : "/sign-in",
        "Cache-Control": "no-store",
      },
    });
  const query = new URL(request.url).searchParams;
  const start = query.get("start");
  if (start && (await owns(user.userId, start))) {
    const state = random(),
      verifier = random();
    // A pending exchange must not replace working access in another tab.
    const file = query.get("file");
    await saveGrant(user.key + ":oauth:" + state, {
      pending: {
        state,
        verifier,
        id: start,
        handover: query.get("handover") === "1",
        choose: query.get("choose") === "1",
        map:
          query.get("map") === "1"
            ? {
                file: file && file.length <= 1024 ? file : undefined,
                legacy: query.get("version") === "1",
                rebuild: query.get("rebuild") === "1",
              }
            : undefined,
      },
      expires: Date.now() + 600000,
    });
    const params = new URLSearchParams({
      client_id: app.client_id,
      redirect_uri: app.redirect_uri,
      state,
      code_challenge_method: "S256",
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    });
    return Response.redirect(
      "https://github.com/login/oauth/authorize?" + params,
      302,
    );
  }
  const back = (result: string) =>
    Response.redirect(app.origin + "/projects?github=" + result, 302);
  const state = query.get("state");
  if (!state || !/^[a-zA-Z0-9_-]{43}$/.test(state)) return back("failed");
  const exchange = user.key + ":oauth:" + state;
  const pending = (await readGrant(exchange))?.pending;
  if (!pending || pending.state !== state) return back("failed");
  await clearGrant(exchange);
  const finish = (ok: boolean) => {
    if (pending.handover)
      return Response.redirect(
        app.origin +
          "/projects/knowledge?" +
          new URLSearchParams({
            project: pending.id,
            handoverAuth: ok ? "return" : "failed",
          }),
        302,
      );
    if (!pending.map)
      return back(
        ok
          ? encodeURIComponent(pending.id) + (pending.choose ? "&choose=1" : "")
          : "failed",
      );
    const { file, legacy, rebuild } = pending.map;
    const params = new URLSearchParams({
      id: pending.id,
      mapAuth: ok ? (rebuild ? "rebuild" : "return") : "failed",
    });
    if (legacy) params.set("version", "1");
    if (file) params.set("file", file);
    return Response.redirect(app.origin + "/projects/map?" + params, 302);
  };
  const code = query.get("code");
  if (!code) return finish(false);
  try {
    const res = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
      headers: { Accept: "application/json" },
      body: new URLSearchParams({
        client_id: app.client_id,
        client_secret: app.client_secret,
        code,
        redirect_uri: app.redirect_uri,
        code_verifier: pending.verifier,
      }),
    });
    if (!res.ok) return finish(false);
    await saveGrant(user.key, credentials(await res.json()));
    return finish(true);
  } catch {
    return finish(false);
  }
}

function credentials(value: unknown) {
  const pair = z
    .object({
      access_token: z.string().min(1),
      expires_in: z.number().positive().optional(),
      refresh_token: z.string().min(1).optional(),
      refresh_token_expires_in: z.number().positive().optional(),
    })
    .parse(value);
  const now = Date.now();
  const renewable =
    pair.refresh_token && pair.refresh_token_expires_in && pair.expires_in;
  const life = renewable
    ? pair.expires_in!
    : Math.min(1800, pair.expires_in ?? 1800);
  return {
    token: pair.access_token,
    refresh: renewable ? pair.refresh_token : undefined,
    accessUntil: now + life * 1000,
    expires: now + 1000 * (renewable ? pair.refresh_token_expires_in! : life),
  };
}
const renewing = new Map<string, Promise<string | undefined>>();
async function access(
  key: string,
  app: NonNullable<ReturnType<typeof config>>,
  rejected?: string,
) {
  const pending = renewing.get(key);
  if (pending) return pending;
  const result = (async () => {
    const grant = await readGrant(key);
    if (
      !grant?.token ||
      !grant.refresh ||
      !grant.accessUntil ||
      (grant.token !== rejected && grant.accessUntil > Date.now() + 15000)
    )
      return grant?.token;
    const res = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
      headers: { Accept: "application/json" },
      body: new URLSearchParams({
        client_id: app.client_id,
        client_secret: app.client_secret,
        grant_type: "refresh_token",
        refresh_token: grant.refresh,
      }),
    });
    const body = await res.json();
    const latest = await readGrant(key);
    if (latest?.refresh !== grant.refresh) return latest?.token;
    if (body.error === "bad_refresh_token" || body.error === "invalid_grant")
      return undefined;
    if (!res.ok || body.error) throw Error("GitHub renewal unavailable");
    const next = credentials(body);
    await saveGrant(key, next);
    return next.token;
  })();
  renewing.set(key, result);
  try {
    return await result;
  } finally {
    renewing.delete(key);
  }
}

class GitHubUnauthorized extends Error {}
async function pages<T>(
  path: string,
  token: string,
  schema: z.ZodType<T>,
  key?: string,
) {
  const rows: T[] = [];
  for (let page = 1; page <= 20; page++) {
    const res = await fetch(
      "https://api.github.com" + path + "?per_page=100&page=" + page,
      {
        headers: {
          Authorization: "Bearer " + token,
          Accept: "application/vnd.github+json",
        },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(12000),
      },
    );
    if (res.status === 401) throw new GitHubUnauthorized();
    if (!res.ok) throw Error("GitHub unavailable");
    const body = await res.json();
    rows.push(...schema.array().parse(key ? body[key] : body));
    if (!res.headers.get("link")?.includes('rel="next"')) return rows;
  }
  throw Error("Too many pages");
}
const installation = z.object({
  id: z.number().int(),
  permissions: z.object({ contents: z.string().optional() }),
});
const repository = z.object({
  id: z.number().int(),
  full_name: pin.shape.repo,
  default_branch: z.string(),
  private: z.boolean(),
});
const branch = z.object({
  name: z.string(),
  commit: z.object({ sha: pin.shape.sha }),
});
async function repositories(token: string) {
  const installations = await pages(
    "/user/installations",
    token,
    installation,
    "installations",
  );
  const repos: z.infer<typeof repository>[] = [];
  for (const entry of installations) {
    if (entry.permissions.contents !== "read") continue;
    repos.push(
      ...(await pages(
        "/user/installations/" + entry.id + "/repositories",
        token,
        repository,
        "repositories",
      )),
    );
  }
  return repos;
}
// Compare regular files at immutable commits, never branch names or a partial diff.
async function observe(
  owner: string,
  id: string,
  saved: Pin,
  branches: { name: string; sha: string }[],
  read: (url: string) => Promise<Response>,
) {
  const head = branches.find((b) => b.name === saved.branch)?.sha;
  if (!head || head === saved.sha)
    return saveObservation(owner, id, saved, branches);
  const kb = await loadKnowledge({ project: id }, owner);
  const paths = new Set(
    kb?.records.filter((r) => r.pin.sha === saved.sha).map((r) => r.path),
  );
  if (!paths.size) return saveObservation(owner, id, saved, branches);
  async function blobs(sha: string) {
    const reply = await read(
      "https://api.github.com/repos/" +
        saved.repo +
        "/git/trees/" +
        sha +
        "?recursive=1",
    );
    if (!reply.ok) throw Error("Tree unavailable");
    const data = await reply.json();
    if (data.truncated !== false || !Array.isArray(data.tree))
      throw Error("Incomplete tree");
    const files = new Map<string, string>();
    for (const file of data.tree) {
      if (!paths.has(file.path)) continue;
      if (files.has(file.path)) throw Error("Duplicate path");
      if (
        file.type === "blob" &&
        ["100644", "100755"].includes(file.mode) &&
        typeof file.sha === "string" &&
        /^[a-f0-9]{40}$/.test(file.sha)
      )
        files.set(file.path, file.mode + ":" + file.sha);
    }
    return files;
  }
  let unchanged: string[] = [];
  try {
    const [before, after] = await Promise.all([blobs(saved.sha), blobs(head)]);
    unchanged = [...paths].filter(
      (path) => before.has(path) && before.get(path) === after.get(path),
    );
  } catch {
    // A known branch change must invalidate evidence even if tree lookup fails.
  }
  return saveObservation(owner, id, saved, branches, unchanged);
}

export async function POST(request: Request) {
  const app = config(),
    user = await session();
  if (!user) return json({ error: "Sign in again." }, 401);
  if (
    request.headers.get("origin") !==
    (app?.origin ?? new URL(request.url).origin)
  )
    return json({ error: "Use the configured app origin." }, 403);
  const raw = await request.json().catch(() => null);
  if (!raw || typeof raw.id !== "string" || !(await owns(user.userId, raw.id)))
    return json({ error: "Project unavailable." }, 403);
  const checking = raw.checkRevision === true;
  const savedPin = checking
    ? (await loadProjects()).drafts.find((d) => d.id === raw.id)?.pin
    : undefined;
  if (checking && !savedPin)
    return json({ error: "Save a connection first." }, 409);
  if (savedPin?.publicPreview) {
    try {
      const found = await publicRevision(savedPin.repo);
      return json({
        revision: await observe(
          user.userId,
          raw.id,
          savedPin,
          found.branches,
          (url) =>
            fetch(url, {
              credentials: "omit",
              redirect: "error",
              cache: "no-store",
              signal: AbortSignal.timeout(12000),
            }),
        ),
      });
    } catch {
      return json(
        {
          error:
            "Public revision check failed. The last successful check is unchanged.",
        },
        502,
      );
    }
  }
  if (checking && !app)
    return json(
      { error: "Reconnect the GitHub App before checking this branch." },
      403,
    );
  const input = savedPin ? { id: raw.id, repo: savedPin.repo } : raw;
  if (input.kt !== undefined && input.ai !== true)
    return json({ error: "Confirm question generation." }, 400);
  if (
    input.ai === true &&
    (input.confirmed !== true ||
      input.tree !== true ||
      !Array.isArray(input.paths) ||
      !input.paths.length ||
      (!app && input.publicPreview !== true) ||
      process.env.CI === "true")
  )
    return json(
      {
        error: "Live analysis requires GitHub configuration and confirmation.",
      },
      403,
    );
  if (input.ai === true && !process.env.GROQ_API_KEY?.trim())
    return json(
      {
        error:
          "Groq is not configured. Your local overview is still available.",
      },
      503,
    );
  if (input.publicPreview === true && !input.tree) {
    const parsed = pin.safeParse(input);
    if (!parsed.success)
      return json({ error: "Invalid repository selection." }, 400);
    try {
      const verified = await publicRevision(parsed.data.repo, parsed.data);
      const value = { ...parsed.data, repo: verified.full_name };
      await attachVerifiedPin(user.userId, input.id, value);
      return json({ pin: value });
    } catch {
      return json(
        {
          error:
            "Could not verify this public commit. Check GitHub access and select the branch again.",
          publicOnly: true,
          repos: [],
        },
        409,
      );
    }
  }
  const anonymous = input.publicPreview === true && input.tree === true;
  let token: string | undefined;
  try {
    if (!anonymous && app) token = await access(user.key, app);
  } catch {
    return json(
      {
        error:
          "GitHub could not renew access. Retry shortly. Your saved revision is unchanged.",
      },
      502,
    );
  }
  // One renewal budget for the entire request, including concurrent file reads.
  let renewal: Promise<string | undefined> | undefined;
  // Retry only authenticated GitHub reads. Writes and model calls stay outside.
  async function authenticated<T>(
    read: (credential: string) => Promise<T>,
  ): Promise<T> {
    const used = token;
    if (!used || !app || anonymous || !user) throw new GitHubUnauthorized();
    try {
      return await read(used);
    } catch (error) {
      if (!(error instanceof GitHubUnauthorized)) throw error;
      const next = await (renewal ??= access(user.key, app, used));
      if (!next || next === used) throw error;
      token = next;
      return read(next);
    }
  }
  const readSource = async (url: string, raw = false) => {
    const read = (credential?: string) => {
      const headers: Record<string, string> = {};
      if (credential) headers.Authorization = "Bearer " + credential;
      if (raw) headers.Accept = "application/vnd.github.raw+json";
      return fetch(url, {
        headers,
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
    };
    if (anonymous) return read();
    return authenticated(async (credential) => {
      const response = await read(credential);
      if (response.status === 401) throw new GitHubUnauthorized();
      return response;
    });
  };
  try {
    let selected: Pick<z.infer<typeof repository>, "full_name" | "private">;
    if (anonymous) {
      // A public pin is checked against the owned draft below. Never attach a grant.
      selected = { full_name: input.repo, private: false };
    } else {
      if (!app) return json({ publicOnly: true, repos: [] });

      const install =
        "https://github.com/apps/" +
        encodeURIComponent(app.slug) +
        "/installations/new";
      if (!token) return json({ authorize: true, install });
      const repos = await authenticated(repositories);
      if (!input.repo) return json({ repos, install });
      const found = repos.find((r) => r.full_name === input.repo);
      if (!found) return json({ error: "Repository access unavailable." }, 403);
      selected = found;
    }
    if (input.tree === true) {
      if (input.ai === true && selected.private && input.allowPrivate !== true)
        return json(
          {
            error: "Private repository. Confirm private source sharing first.",
          },
          403,
        );
      const projects = await loadProjects();
      const saved = projects.drafts.find((d) => d.id === input.id)?.pin;
      if (
        projects.owner !== user.userId ||
        !saved ||
        !!saved.publicPreview !== anonymous ||
        saved.repo !== selected.full_name ||
        saved.sha !== input.sha ||
        saved.branch !== input.branch
      )
        return json({ error: "Reload the saved connection." }, 403);
      const response = await readSource(
        "https://api.github.com/repos/" +
          saved.repo +
          "/git/trees/" +
          saved.sha +
          "?recursive=1",
      );
      if (!response.ok)
        return json({ error: "Cannot read this revision." }, 502);
      const listing = await response.json();
      if (input.map === true && input.paths === undefined) {
        input.paths = tree
          .parse(listing)
          .tree.filter((e) =>
            ["Source", "Dependencies", "Documentation"].includes(classify(e)),
          )
          .slice(0, 120)
          .map((e) => e.path);
      }
      if (input.paths === undefined)
        return json(
          input.visibility === true
            ? { ...listing, private: selected.private }
            : listing,
        );
      const paths = z
        .array(z.string())
        .min(1)
        .max(input.ai === true || input.map === true ? 120 : 40)
        .parse(input.paths);
      const safe = new Set(
        tree
          .parse(listing)
          .tree.filter((e) => allowed.includes(classify(e)))
          .map((e) => e.path),
      );
      if (
        paths.some((path) => !safe.has(path)) ||
        new Set(paths).size !== paths.length
      )
        return json({ error: "Review file selection." }, 400);
      const { snapshot } = await import("../map/storage");
      const previous =
        input.map === true
          ? await snapshot(user.userId, input.id, saved)
          : null;
      const { read, cached, edges } = previous
        ? (await import("../map/extract")).plan(
            previous.graph ?? previous.previous,
            paths,
            listing.tree,
          )
        : { read: paths, cached: [], edges: [] };
      const files = [];
      for (let i = 0; i < read.length; i += 5) {
        files.push(
          ...(await Promise.all(
            read.slice(i, i + 5).map(async (path) => {
              const url =
                "https://api.github.com/repos/" +
                saved.repo +
                "/contents/" +
                path.split("/").map(encodeURIComponent).join("/") +
                "?ref=" +
                saved.sha;
              const raw = await readSource(url, true);
              if (!raw.ok) throw Error("Read failed");
              const text = await raw.text();
              if (text.length > 512000) throw Error("Oversized");
              return { path, text };
            }),
          )),
        );
      }
      let analysisGraph;
      if (input.map === true || (input.ai === true && input.kt === undefined)) {
        const { extract } = await import("../map/extract");
        const graph = extract(files, cached, edges);
        analysisGraph = graph;
        if (!(await snapshot(user.userId, input.id, saved, { graph })))
          return json({ error: "Revision changed." }, 409);
        if (input.map === true) return json({ mapped: graph.nodes.length });
      }
      if (input.ai === true) {
        try {
          const report =
            input.kt !== undefined
              ? await generateQuestions(files, user.userId, input.kt)
              : await understand(files, user.userId, analysisGraph);
          if (report === "invalid")
            return json(
              {
                error:
                  "Check approval, overview length, sensitive text and cited repository lines.",
              },
              400,
            );
          if (!report)
            return json(
              {
                error:
                  "Your account already has an active analysis or reached five starts in the last hour.",
              },
              429,
            );
          if ("questions" in report) {
            const graph = (await snapshot(user.userId, input.id, saved))?.graph;
            if (graph)
              return json({
                ...report,
                questions: (await import("../map/model")).prioritize(
                  report.questions,
                  graph,
                ),
              });
          }
          return json(report);
        } catch (error) {
          if (error instanceof Error && error.message === "Groq limit")
            return json(
              {
                error:
                  "Groq request limit reached. Wait or select fewer files. Your review is unchanged.",
              },
              429,
            );
          return json(
            {
              error:
                input.kt !== undefined
                  ? "Groq could not produce verified questions. Your approval is saved."
                  : "Groq could not produce a source-linked overview. Your review is unchanged.",
            },
            502,
          );
        }
      }
      return json({ files });
    }
    if (!token) return json({ authorize: true });
    const listBranches = (credential: string) =>
      pages("/repos/" + selected.full_name + "/branches", credential, branch);
    const branches = await authenticated(listBranches);
    if (savedPin)
      return json({
        revision: await observe(
          user.userId,
          input.id,
          savedPin,
          branches.map((b) => ({ name: b.name, sha: b.commit.sha })),
          readSource,
        ),
      });
    if (input.branch === undefined)
      return json({
        branches: branches.map((b) => ({ name: b.name, sha: b.commit.sha })),
      });
    const value = pin.parse(input);
    if (
      !branches.some(
        (b) => b.name === value.branch && b.commit.sha === value.sha,
      )
    )
      return json(
        { error: "Branch changed. Reload and review the current commit." },
        409,
      );
    await attachVerifiedPin(user.userId, input.id, value);
    return json({ pin: value });
  } catch (error) {
    if (error instanceof GitHubUnauthorized) return json({ authorize: true });
    return json(
      { error: "Could not verify GitHub access. Retry or reconnect." },
      502,
    );
  }
}
