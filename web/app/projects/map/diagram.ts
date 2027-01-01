import type { Graph, Unit, Edge } from "./model";

// Several observations (import, JSX, call) can support one directed file pair.
export function fileLinks(g: Graph) {
  const nodes = new Set(g.nodes.map((n) => n.path));
  const pairs = new Map<string, Edge>();
  for (const edge of g.edges) {
    if (edge.from === edge.to || !nodes.has(edge.from) || !nodes.has(edge.to))
      continue;
    const id = JSON.stringify([edge.from, edge.to]);
    if (!pairs.has(id) || edge.kind === "calls" || edge.kind === "renders")
      pairs.set(id, edge);
  }
  return [...pairs.values()];
}

export function entry(g: Graph, requested: string | null) {
  const counts = new Map<string, number>();
  for (const { from, to } of fileLinks(g)) {
    counts.set(from, (counts.get(from) ?? 0) + 1);
    counts.set(to, (counts.get(to) ?? 0) + 1);
  }
  const connected = g.nodes.filter((n) => counts.has(n.path));
  return (
    g.nodes.find((n) => n.path === requested) ??
    connected.find((n) => n.title === "/") ??
    connected.sort((a, b) => counts.get(b.path)! - counts.get(a.path)!)[0] ??
    g.nodes[0]
  );
}

type Point = { x: number; y: number; unit: Unit };
export function diagram(
  nodes: Unit[],
  links: Edge[],
  selected: Unit,
  stack: boolean,
) {
  const edges = links.filter(
    (e) => e.from === selected.path || e.to === selected.path,
  );
  const incoming = new Set(edges.map((e) => e.from)),
    outgoing = new Set(edges.map((e) => e.to));
  const active = [
    nodes.filter((n) => n !== selected && incoming.has(n.path)),
    [selected],
    nodes.filter(
      (n) => n !== selected && !incoming.has(n.path) && outgoing.has(n.path),
    ),
  ].filter((col) => col.length);
  const width = 232,
    height = 88,
    row = 108,
    gap = 112,
    margin = 38;
  const rows = Math.max(...active.map((c) => c.length));
  const points = new Map<string, Point>();
  const h = (stack ? active.flat().length : rows) * row;
  const w = stack ? width : active.length * (width + gap) - gap;
  let slot = 0;
  active.forEach((col, i) =>
    col.forEach((unit, j) => {
      points.set(unit.path, {
        unit,
        x: margin + (stack ? 0 : i * (width + gap)),
        y:
          margin +
          (stack ? slot++ * row : ((rows - col.length) * row) / 2 + j * row),
      });
    }),
  );
  const wires = edges.map((edge, i) => {
    const a = points.get(edge.from)!,
      b = points.get(edge.to)!;
    const y = a.y + height / 2,
      v = b.y + height / 2;
    let d: string;
    if (stack) {
      const side = edge.to === selected.path ? -1 : 1;
      const x = a.x + (side > 0 ? width : 0),
        reach = x + side * (26 + (i % 4) * 5);
      d = `M${x} ${y} C${reach} ${y} ${reach} ${v} ${x + side * 3} ${v}`;
    } else {
      const sign = b.x > a.x ? 1 : -1;
      const offset = sign < 0 ? 12 : 0;
      const x = a.x + (sign === 1 ? width : 0),
        u = b.x + (sign === 1 ? 0 : width) - sign * 4;
      const mid = (x + u) / 2;
      d = `M${x} ${y + offset} C${mid} ${y + offset} ${mid} ${v + offset} ${u} ${v + offset}`;
    }
    return { ...edge, d, active: true };
  });
  return {
    width: w + 2 * margin,
    height: h + 2 * margin - (row - height),
    nodeWidth: width,
    nodeHeight: height,
    points: [...points.values()],
    wires,
  };
}

// Settle a deterministic spring layout once per repository or viewport.
// Snap to staggered slots so even heavily connected files remain selectable.
export function networkLayout(
  nodes: Unit[],
  links: Edge[],
  viewport: { width: number; height: number },
) {
  const width = Math.max(300, Math.floor((viewport.width - 2) / 0.8)),
    height = Math.max(260, Math.floor((viewport.height - 2) / 0.8));
  const cols = Math.max(
    1,
    Math.ceil(Math.sqrt((nodes.length * 1.35 * width) / height)),
  );
  const rows = Math.max(1, Math.ceil((nodes.length * 1.35) / cols));
  const dx = width / (cols + 0.5),
    dy = height / rows;
  const size = Math.min(48, Math.min(dx, dy) * 0.65);
  const slots = Array.from({ length: cols * rows }, (_, i) => {
    const row = Math.floor(i / cols);
    return {
      x: dx * ((i % cols) + 0.5 + 0.5 * (row % 2)),
      y: dy * (row + 0.5),
    };
  });
  const points = nodes.map((unit, i) => ({
    unit,
    x: width / 2 + (Math.cos(i * 2.4) * Math.sqrt(i) * dx) / 2,
    y: height / 2 + (Math.sin(i * 2.4) * Math.sqrt(i) * dy) / 2,
    degree: 0,
  }));
  const byPath = new Map(points.map((p) => [p.unit.path, p]));
  const connected = links.map((e) => {
    const a = byPath.get(e.from)!,
      b = byPath.get(e.to)!;
    a.degree++;
    b.degree++;
    return { a, b, edge: e };
  });
  const length = Math.min(dx, dy);
  for (let pass = 0; pass < 75; pass++) {
    const cooling = 1 - pass / 80;
    for (const [i, a] of points.entries()) {
      for (let j = 0; j < i; j++) {
        const b = points[j],
          x = a.x - b.x,
          y = a.y - b.y;
        const push =
          cooling *
          Math.min(0.25, (0.055 * length * length) / (1 + x * x + y * y));
        a.x += x * push;
        a.y += y * push;
        b.x -= x * push;
        b.y -= y * push;
      }
      a.x += (width / 2 - a.x) * 0.025 * cooling;
      a.y += (height / 2 - a.y) * 0.025 * cooling;
    }
    for (const { a, b } of connected) {
      const x = a.x - b.x,
        y = a.y - b.y;
      const pull =
        cooling * 0.09 * (1 - length / Math.max(length, Math.hypot(x, y)));
      a.x -= x * pull;
      a.y -= y * pull;
      b.x += x * pull;
      b.y += y * pull;
    }
  }
  for (const point of [...points].sort((a, b) => b.degree - a.degree)) {
    const distance = (s: { x: number; y: number }) =>
      (s.x - point.x) ** 2 + (s.y - point.y) ** 2;
    const best = slots.reduce((a, b) => (distance(a) < distance(b) ? a : b));
    slots.splice(slots.indexOf(best), 1);
    point.x = best.x;
    point.y = best.y;
  }
  const wires = connected.map(({ a, b, edge }) => {
    const x = b.x - a.x,
      y = b.y - a.y,
      dist = Math.hypot(x, y) || 1;
    const ux = x / dist,
      uy = y / dist,
      r = size / 2 + 2;
    const bend = Math.min(32, dist * 0.12);
    return {
      ...edge,
      d: `M${a.x + ux * r} ${a.y + uy * r} Q${(a.x + b.x) / 2 - uy * bend} ${(a.y + b.y) / 2 + ux * bend} ${b.x - ux * r} ${b.y - uy * r}`,
    };
  });
  return {
    width,
    height,
    nodeWidth: size,
    nodeHeight: size,
    points: points.map((p) => ({ ...p, x: p.x - size / 2, y: p.y - size / 2 })),
    wires,
  };
}
