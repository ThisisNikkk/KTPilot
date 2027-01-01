import {
  BookOpen,
  Check,
  FileCode2,
  GitBranch,
  GitCommitHorizontal,
  MessageSquare,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import { orders } from "../../sample.json";

const orange = "#ff6415";
const ink = "#171717";
const revision = orders.revision.slice(0, 7);

export function Layers() {
  return (
    <svg
      className="decisionLayers"
      viewBox="0 0 600 510"
      aria-hidden="true"
      fill="none"
      strokeLinejoin="round"
    >
      <defs>
        <pattern
          id="layerGrid"
          patternUnits="userSpaceOnUse"
          width="46"
          height="23"
        >
          <path
            d="M0 11.5 23 0 46 11.5 23 23Z"
            stroke="#444"
            strokeWidth=".8"
          />
        </pattern>
      </defs>
      <path
        d="M14 345 300 202 586 345 300 488Z"
        fill="url(#layerGrid)"
        stroke="#444"
      />
      <g className="codeSheet">
        <path d="M93 345v13l207 104 207-104v-13" stroke="#777" fill="#111" />
        <path
          d="M93 345 300 242 507 345 300 449Z"
          fill="#202020"
          stroke="#aaa"
        />
        <g
          transform="matrix(.85 .425 -.85 .425 300 258)"
          strokeWidth="7"
          strokeLinecap="round"
        >
          <rect
            width="204"
            height="204"
            rx="10"
            stroke="#555"
            strokeWidth="1.6"
          />
          <path
            d="M22 30h38M40 56h88M40 82h40M64 108h90M40 134h64M22 160h35"
            stroke="#aaa"
          />
          <path d="M74 30h64M97 82h80M120 134h32M70 160h54" stroke={orange} />
        </g>
      </g>
      {[139, 300, 461].map((x) => (
        <g key={x}>
          <path d={`M${x} 345V141`} stroke="#ff9559" strokeDasharray="3 5" />
          <circle cx={x} cy="345" r="5" fill={orange} className="layerPulse" />
        </g>
      ))}
      <g className="decisionSheet">
        <path
          d="M93 245v14l207 104 207-104v-14"
          stroke="#ff9a65"
          fill="#ad3900"
        />
        <path
          d="M93 245 300 142 507 245 300 349Z"
          fill={orange}
          stroke="#ffac71"
        />
        <path
          d="M141 245 300 166 459 245 300 325Z"
          stroke="#ffb487"
          strokeDasharray="3 5"
        />
        <path d="M215 235 389 202 307 290 288 253Z" fill="#fff" />
        <path d="M288 253 389 202 271 246Z" fill="#bd3d00" />
        <path d="M271 246 273 271 288 253Z" fill="#672300" />
      </g>
      <g className="reasonSheet">
        <path d="M116 136v11l184 92 184-92v-11" stroke="#ddd" fill="#aaa" />
        <path
          d="M116 136 300 44 484 136 300 228Z"
          fill="#f5f3ef"
          stroke="white"
        />
        <g transform="matrix(.9 .45 -.9 .45 300 61)">
          <circle cx="36" cy="40" r="20" fill={orange} />
          <path d="M28 40l6 6 12-13" stroke={ink} strokeWidth="5" />
          <path
            d="M72 33H177M72 48H128M21 86H173M21 108H159M21 130H176M21 152H89"
            stroke={ink}
            strokeWidth="7"
            strokeLinecap="round"
          />
        </g>
      </g>
      <g stroke="#bbb">
        <path d="M56 65H132L189 128" />
        <path d="M429 243L492 180H567" stroke={orange} />
        <path d="M200 367L135 430H56" />
      </g>
      <g fill="white">
        <text x="56" y="52">
          Reason
        </text>
        <text x="567" y="166" textAnchor="end" fill="#ff8b4b">
          KTPilot
        </text>
        <text x="56" y="458">
          Code
        </text>
      </g>
    </svg>
  );
}

function Line({ path, delay = 0 }: { path: string; delay?: number }) {
  return (
    <g fill="none" strokeWidth="3" strokeLinecap="round">
      <path d={path} stroke="#d4d1ca" />
      <path
        className="traceLine"
        d={path}
        stroke={orange}
        strokeDasharray="1"
        pathLength="1"
        style={{ animationDelay: delay + "ms" }}
      />
    </g>
  );
}

function Node({
  x,
  y,
  w = 194,
  label,
  Icon,
  signal = false,
  delay = 0,
}: {
  x: number;
  y: number;
  w?: number;
  label: string;
  Icon: LucideIcon;
  signal?: boolean;
  delay?: number;
}) {
  return (
    <g transform={`translate(${x - w / 2} ${y - 31})`}>
      <g className="flowNode" style={{ animationDelay: delay + "ms" }}>
        <rect
          width={w}
          height="62"
          y="5"
          rx="10"
          fill={signal ? "#a93600" : "#050505"}
        />
        <rect width={w} height="62" rx="10" fill={signal ? orange : ink} />
        <Icon
          x={16}
          y={18}
          width={26}
          height={26}
          color={signal ? ink : "#ff8542"}
        />
        <text x="54" y="38" fill={signal ? ink : "white"}>
          {label}
        </text>
      </g>
    </g>
  );
}

function Connect() {
  return (
    <>
      <Line path="M76 188H528" />
      <Line path="M163 188C218 188 198 75 264 75H432" delay={260} />
      {[76, 163, 249, 337, 430, 528].map((x) => (
        <circle
          key={x}
          cx={x}
          cy={188}
          r="9"
          fill="#fff"
          stroke={ink}
          strokeWidth="4"
        />
      ))}
      <circle
        cx="337"
        cy="188"
        r="20"
        stroke={orange}
        strokeWidth="3"
        fill="#fff"
      />
      <circle cx="337" cy="188" r="9" fill={orange} />
      <Line path="M337 208V267" delay={630} />
      <Node
        x={337}
        y={299}
        w={210}
        Icon={GitCommitHorizontal}
        label={revision}
        signal
        delay={950}
      />
      <Node x={350} y={73} w={230} Icon={GitBranch} label="Orders" />
      <text x="70" y="152">
        Git history
      </text>
      <text x="337" y="370" textAnchor="middle">
        Pinned revision
      </text>
    </>
  );
}
function MapView() {
  return (
    <>
      <Line path="M300 75V262" />
      <Line
        path="M300 251V267Q300 282 285 282H159Q145 282 145 297V320"
        delay={550}
      />
      <Line
        path="M300 251V267Q300 282 315 282H441Q455 282 455 297V320"
        delay={550}
      />
      <Node x={300} y={43} w={244} Icon={FileCode2} label="checkout.html" />
      <Node x={300} y={137} Icon={FileCode2} label="api.py" delay={230} />
      <Node x={300} y={231} Icon={FileCode2} label="service.py" delay={470} />
      <Node x={145} y={339} Icon={FileCode2} label="store.py" delay={860} />
      <Node
        x={455}
        y={339}
        w={211}
        Icon={FileCode2}
        label="pricing.py"
        delay={950}
        signal
      />
    </>
  );
}
function Capture() {
  return (
    <>
      <Line path="M300 70V330" />
      <Node x={300} y={54} w={226} Icon={FileCode2} label="pricing.py" />
      <g className="flowNode" style={{ animationDelay: "350ms" }}>
        <rect
          x="66"
          y="126"
          width="468"
          height="118"
          rx="14"
          fill="#fff"
          stroke={ink}
          strokeWidth="2"
        />
        <path
          d="M66 141Q66 126 81 126H519Q534 126 534 141V170H66Z"
          fill={ink}
        />
        <text x="89" y="156" fill="#ff8b4b">
          KTPilot asks
        </text>
        <text x="89" y="215">
          Why are coupons disabled?
        </text>
      </g>
      <Node
        x={300}
        y={320}
        w={302}
        label="Developer answer"
        Icon={MessageSquare}
        signal
        delay={850}
      />
    </>
  );
}
function Review() {
  return (
    <>
      <Line path="M151 85V125Q151 139 165 139H435Q449 139 449 125V85" />
      <Line path="M300 139V327" delay={450} />
      <Node x={151} y={60} w={225} Icon={MessageSquare} label="Original" />
      <Node x={449} y={60} w={225} Icon={BookOpen} label="Draft" />
      <g className="flowNode" style={{ animationDelay: "540ms" }}>
        <rect
          x="119"
          y="174"
          width="362"
          height="92"
          fill="white"
          stroke="#bbb"
          rx="10"
        />
        {["Payment pending", "Keep disabled"].map((item, i) => (
          <g key={item} transform={`translate(155 ${205 + i * 38})`}>
            <Check y={-18} color="#ad3900" />
            <text x={40}>{item}</text>
          </g>
        ))}
      </g>
      <Node
        x={300}
        y={336}
        w={304}
        Icon={Check}
        signal
        label={"Approved · " + orders.decision.id}
        delay={1020}
      />
    </>
  );
}
function Retrieve() {
  return (
    <>
      <Line path="M300 84V314" />
      <Line
        path="M300 114Q300 133 280 133H161Q143 133 143 151V205"
        delay={260}
      />
      <Line
        path="M300 114Q300 133 320 133H439Q457 133 457 151V205"
        delay={260}
      />
      <Node
        x={300}
        y={54}
        w={280}
        label={"Decision " + orders.decision.id}
        Icon={Check}
        signal
      />
      <Node
        x={143}
        y={210}
        w={226}
        label="Developer"
        Icon={BookOpen}
        delay={630}
      />
      <Node
        x={457}
        y={210}
        w={226}
        label="AI agent"
        Icon={Terminal}
        delay={630}
      />
      <text x="143" y="293" textAnchor="middle">
        Handover
      </text>
      <text x="457" y="293" textAnchor="middle">
        MCP
      </text>
      <Node
        x={300}
        y={345}
        w={358}
        label={"pricing.py · " + revision}
        Icon={FileCode2}
        delay={980}
      />
    </>
  );
}
const drawings = {
  connect: Connect,
  map: MapView,
  capture: Capture,
  review: Review,
  retrieve: Retrieve,
};

export function Illustration({
  stage,
  description,
}: {
  stage: keyof typeof drawings;
  description: string;
}) {
  const Scene = drawings[stage];
  return (
    <svg
      className="flowDrawing"
      viewBox="0 0 600 400"
      role="img"
      aria-label={description}
    >
      <Scene />
    </svg>
  );
}
