import { cn } from "@/lib/utils";

type Node = {
  x: number;
  y: number;
  r: number;
  layer: number;
  accent: string;
};

/* A small deterministic "brain graph": three layers, weighted edges. */
const nodes: Node[] = [
  // input layer
  { x: 58, y: 70, r: 4, layer: 0, accent: "var(--accent-cyan)" },
  { x: 58, y: 150, r: 5, layer: 0, accent: "var(--accent-cyan)" },
  { x: 58, y: 230, r: 4, layer: 0, accent: "var(--accent-cyan)" },
  { x: 58, y: 310, r: 4, layer: 0, accent: "var(--accent-sky)" },
  // hidden layer A
  { x: 190, y: 100, r: 5, layer: 1, accent: "var(--accent-indigo)" },
  { x: 190, y: 200, r: 6, layer: 1, accent: "var(--accent-violet)" },
  { x: 190, y: 292, r: 5, layer: 1, accent: "var(--accent-violet)" },
  // hidden layer B
  { x: 322, y: 130, r: 5, layer: 2, accent: "var(--accent-violet)" },
  { x: 322, y: 250, r: 5, layer: 2, accent: "var(--accent-magenta)" },
  // output / core
  { x: 452, y: 190, r: 9, layer: 3, accent: "var(--accent-magenta)" },
];

const edges: [number, number][] = [
  [0, 4], [0, 5], [1, 4], [1, 5], [1, 6], [2, 5], [2, 6], [3, 6], [3, 5],
  [4, 7], [5, 7], [5, 8], [6, 8], [7, 9], [8, 9], [4, 8], [1, 6],
];

export function NeuralHero({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 510 380"
      className={cn("h-full w-full", className)}
      role="img"
      aria-label="Граф узлов NodiFly: контекст стекается в единое ядро"
    >
      <defs>
        <linearGradient id="nf-edge" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--accent-cyan)" stopOpacity="0.1" />
          <stop offset="50%" stopColor="var(--accent-violet)" stopOpacity="0.55" />
          <stop offset="100%" stopColor="var(--accent-magenta)" stopOpacity="0.15" />
        </linearGradient>
        <radialGradient id="nf-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--accent-magenta)" stopOpacity="0.85" />
          <stop offset="100%" stopColor="var(--accent-magenta)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* faint concentric orbits behind the core */}
      <g
        className="nf-orbit"
        style={{ transformOrigin: "452px 190px" }}
        fill="none"
        stroke="var(--foreground)"
        strokeOpacity="0.08"
      >
        <circle cx="452" cy="190" r="52" />
        <circle cx="452" cy="190" r="78" strokeDasharray="3 7" />
      </g>

      {/* edges */}
      <g>
        {edges.map(([a, b], i) => {
          const from = nodes[a];
          const to = nodes[b];
          return (
            <line
              key={i}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke="url(#nf-edge)"
              strokeWidth={i % 3 === 0 ? 1.6 : 1}
              className="nf-link"
              style={{ animationDelay: `${i * 0.35}s` }}
            />
          );
        })}
      </g>

      {/* nodes */}
      <g>
        <circle cx="452" cy="190" r="40" fill="url(#nf-core)" />
        {nodes.map((n, i) => (
          <g key={i} className="nf-node" style={{ animationDelay: `${i * 0.28}s` }}>
            <circle
              cx={n.x}
              cy={n.y}
              r={n.r + 5}
              fill={n.accent}
              opacity="0.16"
            />
            <circle cx={n.x} cy={n.y} r={n.r} fill={n.accent} />
          </g>
        ))}
      </g>
    </svg>
  );
}
