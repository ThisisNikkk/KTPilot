import "server-only";
import ts from "typescript";
import { posix } from "node:path";
import { createHash } from "node:crypto";
import { sensitive, overviewLineLimit } from "../analysis";
import { labelUnit, type Graph, type Edge, type Unit } from "./model";
import { guardedCalls, lookupFallback, shortCircuit } from "./observations";

export function extract(
  files: { path: string; text: string }[],
  cached: Unit[] = [],
  retained: Edge[] = [],
): Graph {
  const nodes = cached.slice(),
    edges = retained.slice();
  const valid = files.filter(
    (f) =>
      f.text.trim() &&
      !sensitive.test(f.text) &&
      !sensitive.test(f.path) &&
      !/[\0\uFFFD]/.test(f.text) &&
      /\.(?:[cm]?[jt]sx?|py|java|sql|html|css|json|md)$/i.test(f.path),
  );
  const paths = new Set([...valid, ...cached].map((f) => f.path));
  let unresolved = cached.reduce((sum, n) => sum + (n.unresolved ?? 0), 0);
  for (const { path, text } of valid) {
    const before = unresolved;
    const lines = text.split(/\r?\n/);
    const symbols = new Map<string, number>(),
      external = new Set<string>(),
      links = new Map<string, string>(),
      operations: Unit["operations"] = [],
      guardedRanges: NonNullable<Unit["guardedRanges"]> = [];
    const base = posix.dirname(path);
    function link(
      spec: string,
      line: number,
      names: string[],
      kind = "imports",
    ) {
      if (
        /\.[cm]?[jt]sx?$/.test(path) &&
        !spec.startsWith(".") &&
        !spec.startsWith("@/")
      ) {
        external.add(spec);
        return;
      }
      const roots = spec.startsWith(".")
        ? [posix.join(base, spec)]
        : spec.startsWith("@/")
          ? ["src/" + spec.slice(2), spec.slice(2)]
          : [spec];
      for (const root of roots) {
        const stem = root.replace(/\.js$/, "");
        const target = [
          root,
          ...[
            ".tsx",
            ".ts",
            ".jsx",
            ".js",
            ".mjs",
            ".py",
            ".java",
            "/index.ts",
            "/index.tsx",
            "/index.js",
            "/index.jsx",
            "/__init__.py",
          ].map((ext) => stem + ext),
        ].find((p) => paths.has(p));
        if (target && target !== path) {
          edges.push({
            from: path,
            to: target,
            line,
            kind,
            quote: lines[line - 1].slice(0, 240),
          });
          for (const n of names) links.set(n, target);
          return;
        }
      }
      if (/^(?:\.|@\/)/.test(spec)) unresolved++;
      else external.add(spec);
    }
    if (/\.[cm]?[jt]sx?$/.test(path)) {
      const file = ts.createSourceFile(
        path,
        text,
        ts.ScriptTarget.Latest,
        true,
      );
      const at = (node: ts.Node) =>
        file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
      const endAt = (node: ts.Node) =>
        file.getLineAndCharacterOfPosition(node.end).line + 1;
      const shortCalls: typeof guardedRanges = [];
      for (const s of file.statements) {
        if (
          ts.isImportDeclaration(s) &&
          ts.isStringLiteral(s.moduleSpecifier)
        ) {
          const c = s.importClause,
            b = c?.namedBindings;
          const names = c?.name ? [c.name.text] : [];
          if (b)
            names.push(
              ...(ts.isNamedImports(b)
                ? b.elements.map((e) => e.name.text)
                : [b.name.text]),
            );
          link(s.moduleSpecifier.text, at(s), names);
        }
        if (
          ts.isExportDeclaration(s) &&
          s.moduleSpecifier &&
          ts.isStringLiteral(s.moduleSpecifier)
        )
          link(s.moduleSpecifier.text, at(s), [], "re-exports");
        if ((ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s)) && s.name)
          symbols.set(s.name.text, at(s));
        if (ts.isVariableStatement(s))
          for (const d of s.declarationList.declarations)
            if (ts.isIdentifier(d.name)) symbols.set(d.name.text, at(d));
      }
      // Keep a short guarded action and an immediately preceding awaited
      // assignment together for the overview. Keep named outer conditions so
      // a claim about the inner action cannot silently drop them.
      function guarded(n: ts.IfStatement) {
        const outerGuards: string[] = [];
        const guards = [n.expression];
        let current = n;
        while (true) {
          const branch: ts.Statement = current.thenStatement;
          const child =
            ts.isBlock(branch) && branch.statements.length === 1
              ? branch.statements[0]
              : branch;
          if (!ts.isIfStatement(child)) break;
          if (ts.isIdentifier(current.expression))
            outerGuards.push(current.expression.text);
          current = child;
          guards.push(child.expression);
        }
        const body = current.thenStatement;
        const last = ts.isBlock(body) ? body.statements.at(-1) : body;
        if (!last) return;
        const end = endAt(last);
        const floor = guardedRanges.at(-1)?.end ?? 0;
        let start = at(n);
        if (start <= floor || end - start >= overviewLineLimit) return;
        let observation: string | undefined;
        const fallback = lookupFallback(n);
        if (
          fallback &&
          at(fallback.handler) > floor &&
          end - at(fallback.handler) < overviewLineLimit
        ) {
          start = at(fallback.handler);
          observation = fallback.claim;
        } else if (ts.isBlock(n.parent) || ts.isSourceFile(n.parent)) {
          const siblings = n.parent.statements;
          const previous = siblings[siblings.indexOf(n) - 1];
          if (
            previous &&
            ts.isVariableStatement(previous) &&
            at(previous) > floor &&
            end - at(previous) < overviewLineLimit
          ) {
            observation = guardedCalls(guards, body, previous);
            if (
              observation ||
              previous.declarationList.declarations.some(
                (d) => d.initializer && ts.isAwaitExpression(d.initializer),
              )
            )
              start = at(previous);
          }
        }
        const code = lines.slice(start - 1, end).join("\n");
        if (code.length <= 300)
          guardedRanges.push({ start, end, outerGuards, observation });
      }
      function visit(n: ts.Node) {
        if (ts.isIfStatement(n) && guardedRanges.length < 12) guarded(n);
        if (
          ts.isVariableStatement(n) &&
          shortCalls.length < 12 &&
          n.getWidth(file) <= 300
        ) {
          const observation = shortCircuit(n);
          if (observation && endAt(n) - at(n) < overviewLineLimit)
            shortCalls.push({
              start: at(n),
              end: endAt(n),
              outerGuards: [],
              observation,
            });
        }
        const call = ts.isCallExpression(n),
          jsx = ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n);
        if (call || jsx) {
          const expr = call ? n.expression : n.tagName,
            name = expr.getText(file),
            line = at(n),
            target = links.get(name.split(".")[0]);
          if (
            call &&
            ["require", "import"].includes(name) &&
            n.arguments[0] &&
            ts.isStringLiteral(n.arguments[0])
          )
            link(n.arguments[0].text, line, [], "loads");
          if (
            target &&
            !edges.some(
              (e) =>
                e.from === path &&
                e.to === target &&
                e.kind === (call ? "calls" : "renders"),
            )
          )
            edges.push({
              from: path,
              to: target,
              line,
              kind: call ? "calls" : "renders",
              quote: lines[line - 1].slice(0, 240),
            });
          if (
            call &&
            /^(fetch$|axios\.|db\.|prisma\.|supabase\.)/.test(name) &&
            operations.length < 12
          )
            operations.push({
              line,
              text: lines[line - 1].trim().slice(0, 160),
            });
        }
        ts.forEachChild(n, visit);
      }
      visit(file);
      for (const call of shortCalls) {
        if (guardedRanges.length === 12) break;
        if (
          !guardedRanges.some(
            (r) => r.start <= call.end && call.start <= r.end,
          ) &&
          lines.slice(call.start - 1, call.end).join("\n").length <= 300
        )
          guardedRanges.push(call);
      }
    } else if (/\.(java|py)$/.test(path)) {
      lines.forEach((s, i) => {
        const m = s.match(/^\s*(?:async\s+)?(?:def|(?:public )?class)\s+(\w+)/);
        if (m) symbols.set(m[1], i + 1);
        const dep = s.match(/^\s*(?:from|import)\s+([\w.]+)/);
        if (dep)
          link(
            dep[1].replace(/^\./, "./").replace(/(\w)\./g, "$1/"),
            i + 1,
            [],
            "possible import",
          );
      });
    }
    const [first, line] = [...symbols].find(([name]) => /^[A-Z]/.test(name)) ??
      [...symbols][0] ?? ["", 1];
    const title = /\/page\.[jt]sx?$/.test(path)
      ? "/" + base.replace(/^(src\/)?app\/?/, "")
      : first || posix.basename(path);
    const kind = /\/route\./.test(path)
      ? "API route"
      : /\/page\./.test(path)
        ? "Page"
        : /\/layout\./.test(path)
          ? "Layout"
          : /\/components\//.test(path)
            ? "Component"
            : /\/data\/|\.sql$/.test(path)
              ? "Data"
              : "Module";
    nodes.push({
      path,
      title,
      kind,
      line,
      code: lines
        .slice(line - 1, line + 7)
        .map((s) => s.slice(0, 180))
        .join("\n"),
      symbols: [...symbols.keys()].slice(0, 40),
      external: [...external].slice(0, 30),
      operations,
      ...(guardedRanges.length ? { guardedRanges } : {}),
      unresolved: unresolved - before,
      hash: createHash("sha1")
        .update("blob " + Buffer.byteLength(text) + "\0")
        .update(text)
        .digest("hex"),
    });
  }
  return {
    format: 2,
    nodes: nodes.map(labelUnit),
    edges: edges.filter((e) => paths.has(e.to)),
    skipped: files.length - valid.length,
    unresolved,
  };
}
export function plan(
  graph: Graph | undefined,
  paths: string[],
  listing: { path: string; sha?: string }[],
) {
  const empty = { read: paths, cached: [] as Unit[], edges: [] as Edge[] };
  if (
    !graph ||
    graph.format !== 2 ||
    graph.nodes.length !== paths.length ||
    graph.nodes.some((n) => !paths.includes(n.path))
  )
    return empty;
  const hashes = new Map(listing.map((x) => [x.path, x.sha]));
  const cached = graph.nodes.filter((n) => hashes.get(n.path) === n.hash);
  const kept = new Set(cached.map((n) => n.path));
  return {
    read: paths.filter((p) => !kept.has(p)),
    cached,
    edges: graph.edges.filter((e) => kept.has(e.from)),
  };
}
