import type { Pin } from "./data";
type Source = { path: string; text: string; origin?: string };
type Evidence = {
  path: string;
  line: number;
  quote: string;
  kind: string;
  origin?: string;
};
const languages: Record<string, string> = {
  py: "Python",
  java: "Java",
  js: "JavaScript",
  jsx: "JavaScript",
  mjs: "JavaScript",
  cjs: "JavaScript",
  ts: "TypeScript",
  tsx: "TypeScript",
};
export const overviewLineLimit = 8;
export const sensitive =
  /-----BEGIN [^\n]*PRIVATE KEY|(?:gh[pousr]_|github_pat_|gsk_|sk-|AKIA)[a-zA-Z0-9_-]{14,}|(?:password|passwd|secret|api[_-]?key|access[_-]?token|authorization|client[_-]?secret)["']?\s*[:=]\s*["'\w]|:\/\/[^/\s:]+:[^\s/]+@|bearer\s+[a-z0-9._-]{12,}/i;
export function summarize(files: Source[]) {
  const evidence: Evidence[] = [],
    skipped: string[] = [],
    stack = new Set<string>(),
    deps = new Set<string>(),
    symbols = new Set<string>(),
    routes = new Set<string>(),
    pages = new Set<string>(),
    sections = new Set<string>(),
    docs: string[] = [],
    folders = new Set<string>();
  let count = 0,
    tests = 0;
  for (const { path, text, origin } of files) {
    if (!text.trim() || /[\0\uFFFD]/.test(text) || sensitive.test(text)) {
      skipped.push(path);
      continue;
    }
    const lines = text.split(/\r?\n/);
    const add = (kind: string, i: number) =>
      evidence.push({
        kind,
        path,
        line: i + 1,
        quote: lines[i].slice(0, 220),
        origin,
      });
    if (!origin) {
      count++;
      if (/(^|\/)robots\.txt$/i.test(path)) continue;
      const page = path.match(/^(?:src\/)?app\/(.*)page\.[jt]sx?$/);
      if (page) {
        pages.add("/" + page[1].replace(/\/$/, ""));
        add(
          "Page file",
          Math.max(
            0,
            lines.findIndex((s) => /export default/.test(s)),
          ),
        );
      }
      if (/\.[jt]sx?$/.test(path)) {
        lines.forEach((s, i) => {
          const heading = s
            .slice(0, 220)
            .match(
              /<h[12]\b[^>]*>\s*([^<>{}]{2,75})<\/h[12]>|^\s*(?:sectionTitle|heading)\s*[:=]\s*["']([^"']{2,75})/i,
            );
          if (heading && sections.size < 10) {
            sections.add((heading[1] || heading[2]).trim());
            add("Page heading", i);
          }
        });
      }
      if (path.includes("/")) folders.add(path.split("/")[0]);
      const lang = languages[path.split(".").pop()!.toLowerCase()];
      if (lang) stack.add(lang);
      if (/(^|\/)(tests?\/|__tests__\/|test_)|\.(spec|test)\./i.test(path))
        tests++;
    }
    if (
      origin ||
      (/\.(md|txt)$/i.test(path) && !path.endsWith("requirements.txt"))
    ) {
      const i = lines.findIndex(
        (s) => s.trim() && !/^\s*(!\[|<|\[!\[)/.test(s),
      );
      if (i >= 0) {
        add(origin ?? "Documentation", i);
        docs.push(
          lines[i]
            .trim()
            .replace(/^#+\s*/, "")
            .slice(0, 150),
        );
      }
      continue;
    }
    if (/(^|\/)package\.json$/.test(path)) {
      try {
        const pkg = JSON.parse(text);
        for (const name of Object.keys({
          ...pkg.dependencies,
          ...pkg.devDependencies,
        }).slice(0, 150)) {
          const i = lines.findIndex((s) => s.includes(JSON.stringify(name)));
          if (i >= 0) {
            deps.add(name);
            add("Dependency", i);
          }
        }
        if (typeof pkg.description === "string" && pkg.description.trim()) {
          const i = lines.findIndex((s) => s.includes('"description"'));
          if (i >= 0) {
            docs.push(pkg.description.slice(0, 150));
            add("Package description", i);
          }
        }
      } catch {
        add("Unparsed manifest", 0);
      }
      continue;
    }
    let hits = 0;
    let imports = 0;
    for (let i = 0; i < lines.length && hits < 12; i++) {
      const s = lines[i].slice(0, 220);
      const dependency = path.endsWith("requirements.txt")
        ? s.match(/^([\w.-]+)/)
        : /\.(java|py)$/.test(path)
          ? s.match(/^\s*(?:from|import)\s+([\w.]+)/)
          : s.match(/\bfrom\s+['"]([@\w-][\w@/.-]*)['"]|<artifactId>([^<]+)/);
      const symbol = s.match(
        /^\s*(?:(?:public|abstract|final|export|default|async|static|private)\s+)*(?:(?:function|def|class|interface|record|enum)\s+(\w+)|(?:const|let)\s+(\w+)\s*=.*=>)/,
      );
      const route = s.match(
        /(?:@|^|\s)(?:app|router|server)\.(get|post|put|patch|delete)\(\s*["']([^"']+)["']/i,
      );
      if (route) {
        routes.add(route[1].toUpperCase() + " " + route[2]);
        add("Route", i);
      } else if (symbol) {
        symbols.add(symbol[1] || symbol[2]);
        add("Declaration", i);
      } else if (dependency && imports++ < 4) {
        deps.add(dependency[1] || dependency[2] || dependency[3]);
        add("Import or dependency", i);
      } else continue;
      hits++;
    }
  }
  if (!count)
    throw Error(
      "No readable repository files remained. Review your selection for binary or sensitive content.",
    );
  const list = (s: Set<string>) => Array.from(s).slice(0, 8).join(", ");
  const gaps = [
    !docs.length && "Purpose is undocumented in the reviewed material.",
    !tests && "No test files identified in this selection.",
    !deps.size && "Dependencies could not be established.",
    "Runtime behavior and business rules need developer confirmation.",
  ].filter(Boolean) as string[];
  const overview = [
    deps.has("next")
      ? "This appears to be a Next.js application."
      : deps.has("react")
        ? "The project includes React."
        : "",
    pages.size ? "Page files suggest these routes — " + list(pages) + "." : "",
    sections.size
      ? "Visible section headings include " + list(sections) + "."
      : "",
    docs.length ? "Documented context — " + docs.slice(0, 3).join(" · ") : "",
    stack.size ? "The selected code uses " + list(stack) + "." : "",
    folders.size ? "Top-level areas include " + list(folders) + "." : "",
    deps.size
      ? "Declared or imported packages include " + list(deps) + "."
      : "",
    symbols.size
      ? "Named components and functions include " + list(symbols) + "."
      : "",
    routes.size ? "Possible endpoints include " + list(routes) + "." : "",
    !symbols.size && !routes.size
      ? "No named entry points were identified in the selected files."
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");
  return {
    overview,
    evidence,
    skipped,
    count,
    gaps,
    languages: Array.from(stack),
  };
}
export type Question = {
  feature: string;
  priority: "High" | "Medium" | "Low";
  question: string;
  reason: string;
  path: string;
  line: number;
  quote: string;
};
export type Review = ReturnType<typeof summarize> & {
  previous?: Review;
  questions?: Question[];
  ai?: {
    coverage: number;
    provider?: "Groq";
    findings: {
      kind: string;
      claim: string;
      path: string;
      line: number;
      quote: string;
    }[];
  };
  edited: string;
  approved: boolean;
};
export async function analyze(
  id: string,
  pin: Pin,
  live: boolean,
  paths: string[],
  docs: File[],
  context: string,
  progress: (s: string) => void,
) {
  if (!paths.length || paths.length > 120)
    throw Error("Select between 1 and 120 files for this demo.");
  const sources: Source[] = [];
  const offline = !live && !pin.publicPreview;
  const samples: Record<string, string> = {
    "README.md":
      pin.repo === "example/orders" ? "# Order dispatch" : "# Reporting",
    "src/orders.py": "def dispatch_order(order):\n    return order.status",
    "src/reports.ts": "export function generateReport() {}",
    "tests/flow.ts": "export function checkFlow() {}",
  };
  const batch = live && !pin.publicPreview ? 20 : 5;
  for (let i = 0; i < paths.length; i += batch) {
    progress("Reading selected files · " + i + " of " + paths.length);
    const part = paths.slice(i, i + batch);
    try {
      if (offline) {
        sources.push(
          ...part.map((path) => ({ path, text: samples[path] ?? "" })),
        );
      } else if (pin.publicPreview) {
        sources.push(
          ...(await Promise.all(
            part.map(async (path) => {
              const url =
                "https://raw.githubusercontent.com/" +
                pin.repo +
                "/" +
                pin.sha +
                "/" +
                path.split("/").map(encodeURIComponent).join("/");
              const response = await fetch(url, {
                credentials: "omit",
                redirect: "error",
                referrerPolicy: "no-referrer",
                signal: AbortSignal.timeout(15000),
              });
              if (!response.ok) throw Error();
              const text = await response.text();
              if (text.length > 512000) throw Error();
              return { path, text };
            }),
          )),
        );
      } else {
        const response = await fetch("/projects/github", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, ...pin, tree: true, paths: part }),
        });
        const result = await response.json();
        if (
          !response.ok ||
          !Array.isArray(result.files) ||
          result.files.length !== part.length
        )
          throw Error();
        sources.push(...result.files);
      }
    } catch {
      throw Error(
        "Could not read the selected files. Check repository access and retry. Reconnect GitHub if your session expired.",
      );
    }
  }
  if (context.trim())
    sources.push({ path: "Additional context", text: context, origin: "Note" });
  for (const doc of docs) {
    progress("Reading " + doc.name);
    if (!doc.size || doc.size > 5242880 || !/\.(txt|md|pdf)$/i.test(doc.name))
      throw Error("Remove invalid documents before retrying.");
    if (/\.pdf$/i.test(doc.name)) {
      try {
        const { extractText } = await import("unpdf");
        const { text } = await extractText(
          new Uint8Array(await doc.arrayBuffer()),
          { mergePages: false },
        );
        if (!text.some((s) => s.trim())) throw Error();
        text.forEach((s, i) =>
          sources.push({
            path: doc.name + " · page " + (i + 1),
            text: s,
            origin: "Upload",
          }),
        );
      } catch {
        throw Error(
          "Could not read " +
            doc.name +
            ". Use a text-based PDF or remove it and retry.",
        );
      }
    } else
      sources.push({
        path: doc.name,
        text: await doc.text(),
        origin: "Upload",
      });
  }
  progress("Checking content, dependencies and evidence");
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
  const report = summarize(sources);
  return { ...report, edited: report.overview, approved: false };
}

export function overviewLabel(findings: { kind: string }[]) {
  const count = findings.filter((f) => f.kind === "Code observation").length;
  if (!count) return "Saved AI analysis";
  return count === findings.length
    ? "Code observations"
    : "Code observations and AI findings";
}

export function aiDraft(
  current: Review,
  ai: NonNullable<Review["ai"]>,
  gaps: string[],
): Review {
  const overview = ai.findings
    .map((f, i) => f.claim + " [" + (i + 1) + "]")
    .join("\n\n");
  return {
    ...current,
    previous: current,
    questions: undefined,
    ai,
    approved: false,
    edited: overview,
    overview,
    gaps: gaps.length ? gaps : current.gaps,
  };
}

export type Snapshot = {
  paths: string[];
  docs: File[];
  context: string;
  report?: Review;
};
export async function connectReview(
  id: string,
  pin: Pin,
  inputs: Snapshot,
  save: (s: Snapshot) => Promise<void>,
  explain: (s: Snapshot) => Promise<void>,
  progress: (s: string) => void,
  live = true,
) {
  if (inputs.report) return;
  const report = await analyze(
    id,
    pin,
    live,
    inputs.paths,
    inputs.docs,
    inputs.context,
    progress,
  );
  const local = { ...inputs, report };
  await save(local);
  if (live) await explain(local);
}
