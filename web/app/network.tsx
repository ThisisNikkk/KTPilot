// Project a square lattice onto each of the three planes.
const cells = Array.from({ length: 9 }, (_, i) => {
  const row = Math.floor(i / 3) - 1,
    col = (i % 3) - 1;
  return { x: 64 * (col - row), y: 32 * (row + col) };
});

function Plane({ y, signal = false }: { y: number; signal?: boolean }) {
  return (
    <g transform={`translate(300 ${y})`}>
      {cells.map(({ x, y }, i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className={signal && i === 2 ? "loose" : undefined}>
            <path
              d="M-60 0v10L0 40 60 10V0L0 30Z"
              fill={signal ? "#a53604" : "#121212"}
              stroke={signal ? "#ff813b" : "#757575"}
            />
            <path
              d="M-60 0 0 -30 60 0 0 30Z"
              fill={signal ? "#ff5c00" : "#1b1b1b"}
              stroke={signal ? "#ffad73" : "#aaa"}
            />
            <path d="M-60 0 0 -30 60 0 0 30Z" fill="url(#mesh)" />
          </g>
        </g>
      ))}
      <path
        d="M-128 0 -64 -32 0 0 64 -32 128 0 M0 0 -64 32 0 64 64 32 0 0 64 -32 0 -64 -64 -32"
        fill="none"
        stroke={signal ? "#5a2003" : "#eee"}
        strokeWidth="1.6"
      />
      {cells.map(({ x, y }, i) => (
        <ellipse
          key={i}
          cx={x}
          cy={y}
          rx="6"
          ry="4.5"
          fill={signal ? "#151515" : i % 2 ? "#ff5c00" : "white"}
          stroke="#151515"
          strokeWidth="2"
        />
      ))}
    </g>
  );
}

function Wires({ y }: { y: number }) {
  return (
    <g transform={`translate(300 ${y})`} className="wires">
      {cells
        .filter(({ y }) => y >= 0)
        .map(({ x, y }, i) => (
          <g key={i}>
            <path
              d={`M${x} ${y}v-124`}
              stroke="#ff7330"
              strokeDasharray="3 5"
            />
            <circle
              className="packet"
              style={{ animationDelay: `${i * 130}ms` }}
              cx={x}
              cy={y}
              r="3"
              fill="#ff742c"
            />
          </g>
        ))}
    </g>
  );
}

export function Network() {
  return (
    <div className="network">
      <svg
        viewBox="0 0 600 574"
        role="img"
        aria-label="Knowledge network. Without KTPilot, decisions lose their link to the code when people leave. With KTPilot, the reasons stay connected to the code."
      >
        <defs>
          <pattern id="mesh" width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M0 6 6 0" stroke="#fff" strokeOpacity=".1" />
          </pattern>
        </defs>
        <path
          d="M112 150V398L300 492 488 398V150M300 56V492"
          fill="none"
          stroke="#777"
          strokeDasharray="2 6"
        />
        <Plane y={398} />
        <Wires y={398} />
        <Plane y={274} signal />
        <Wires y={274} />
        <g className="people">
          <Plane y={150} />
        </g>
        <g fill="none" stroke="currentColor" strokeWidth="1.1">
          <path d="M60 87H122L172 150" />
          <path d="M428 274 485 214H565" stroke="#ff702b" />
          <path d="M172 398 119 463H60" />
        </g>
        <g fill="currentColor" fontSize="16">
          <text x="60" y="76">
            People
          </text>
          <text x="565" y="202" textAnchor="end" fill="#ff702b">
            Decisions
          </text>
          <text x="60" y="488">
            Code
          </text>
        </g>
        <g fontSize="21" fontWeight="600" textAnchor="middle">
          <text className="withoutPilot" x="300" y="545" fill="#ccc">
            Without KTPilot
          </text>
          <text className="withPilot" x="300" y="545" fill="#ff813d">
            With KTPilot
          </text>
        </g>
      </svg>
    </div>
  );
}
