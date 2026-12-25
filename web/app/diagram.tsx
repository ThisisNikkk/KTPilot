import { useEffect, useState, useRef } from "react";
import { LockKeyhole, ChevronRight } from "lucide-react";
import { styles, Tile, file, type Item } from "./model";

type Props = { nodes: Item[]; item: Item; choose: (n: Item) => void };
export function ListView({ nodes, item, choose }: Props) {
  return (
    <div className="list">
      {nodes.map((n) => (
        <button
          key={n.id}
          className="result"
          aria-pressed={n.id === item.id}
          onClick={() => choose(n)}
        >
          <Tile item={n} />
          <span>
            {styles[n.symbol].title}
            <small>{n.symbol}</small>
          </span>
          <small>{file(n)}</small>
          <ChevronRight />
        </button>
      ))}
    </div>
  );
}

export function Diagram({
  nodes,
  item,
  edges,
  zoom,
  choose,
}: Props & {
  edges: {
    source: string;
    target: string;
    disabled?: boolean;
    method?: string;
    route?: string;
  }[];
  zoom: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState([780, 610]);
  useEffect(() => {
    const el = ref.current!;
    const observer = new ResizeObserver(() =>
      setSize([el.clientWidth, el.clientHeight]),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const [w, h] = size;
  const narrow = w < 545;
  const width = narrow ? Math.max(w, 320) : Math.min(950, w);
  const height = Math.max(485, Math.min(780, h));
  const card = narrow
    ? Math.min(194, width * 0.46)
    : Math.min(246, width * 0.39);
  const half = narrow ? 30 : 34;
  function position(id: string) {
    const { x, y } = styles[nodes.find((n) => n.id === id)!.symbol];
    return [
      (width * (narrow ? (x === 50 ? 50 : x < 50 ? 25 : 75) : x)) / 100,
      (height * y) / 100,
    ];
  }
  useEffect(() => {
    if (ref.current) {
      ref.current.scrollLeft = Math.max(0, (width * zoom - w) / 2);
      ref.current.scrollTop = Math.max(0, (height * zoom - h) / 2);
    }
  }, [zoom, w, h, width, height]);
  return (
    <div ref={ref} className="viewport">
      <div
        className="sheet"
        style={{ width: width * zoom, height: height * zoom }}
      >
        <div
          className="plane"
          style={{ width, height, transform: "scale(" + zoom + ")" }}
        >
          <svg width={width} height={height} aria-hidden>
            {edges.map((e) => {
              const [a, b] = position(e.source),
                [x, y] = position(e.target);
              const start = b + half,
                end = y - half,
                mid = (start + end) / 2;
              const hot = e.source === item.id || e.target === item.id;
              const color = e.disabled
                ? "var(--held)"
                : hot
                  ? "var(--signal)"
                  : "var(--wire)";
              const dir = Math.sign(x - a),
                r = Math.min(17, (end - start) / 2 - 1);
              const path =
                a === x
                  ? "M" + a + " " + start + "V" + end
                  : `M${a} ${start} V${mid - r} Q${a} ${mid} ${a + dir * r} ${mid} H${x - dir * r} Q${x} ${mid} ${x} ${mid + r} V${end}`;
              return (
                <g
                  key={e.source + e.target}
                  stroke={color}
                  fill="none"
                  strokeWidth="1.65"
                >
                  <path
                    d={path}
                    strokeDasharray={e.disabled ? "5 4" : undefined}
                  />
                  <circle cx={a} cy={start + 1} r="3" fill="var(--canvas)" />
                  <path
                    d={`M${x - 4} ${end - 7}l4 5 4 -5`}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {e.method && (
                    <text
                      x={a + 12}
                      y={mid + 4}
                      stroke="none"
                      fontFamily="var(--mono)"
                      fontSize={narrow ? 10 : 12}
                      fill="#bababa"
                    >
                      {e.method} {e.route}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          {nodes.map((n) => {
            const [x, y] = position(n.id);
            const disabled = edges.some((e) => e.target === n.id && e.disabled);
            return (
              <button
                key={n.id}
                className={"node " + (disabled ? "held" : "")}
                aria-description={disabled ? "Disabled branch" : undefined}
                aria-pressed={n.id === item.id}
                style={{ left: x, top: y, width: card, height: half * 2 }}
                onClick={() => choose(n)}
              >
                <Tile item={n} />
                <span className="label">
                  {styles[n.symbol].title}
                  <small>
                    {n.id.startsWith("table:") ? "SQLite table" : file(n)}
                  </small>
                </span>
                {disabled && <LockKeyhole size={14} className="lock" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
