import { useId } from "react";
import type { PortfolioAccent } from "@/lib/demo/portfolio-types";
import { cn } from "@/lib/utils";

const titles = {
  dashboard: "Обзор",
  board: "Канбан",
  graph: "Граф",
  timeline: "Таймлайн",
  brain: "AI-диспетчер",
  integrations: "Интеграции",
  portfolio: "Portfolio Forge",
};
export type ShotKind = keyof typeof titles;
type ShotProps = { kind: ShotKind; accent?: PortfolioAccent; className?: string };

const card = "var(--card)";
const muted = "var(--muted)";
const ink = "var(--foreground)";
const subtle = "var(--muted-foreground)";
const border = "var(--border)";
const green = "var(--accent-emerald)";
const rose = "var(--accent-rose)";
const mono = "ui-monospace, monospace";
const tasks = ["Схема данных", "Авторизация", "Граф связей", "Капсула AI", "Вебхуки", "Дизайн-кит", "Релиз"];

function Panel({ x = 0, y = 0, w, h }: { x?: number; y?: number; w: number; h: number }) {
  return <rect x={x} y={y} width={w} height={h} rx="16" fill={card} stroke={border} />;
}

function ScreenBody({ kind, color }: { kind: ShotKind; color: string }) {
  // Decorative series never own a hue — one ink plus two graphite steps.
  // Green/rose appear only where they mean success or a blocker.
  const colors = [color, subtle, color, subtle];
  switch (kind) {
    case "dashboard":
    case "portfolio": {
      const portfolio = kind === "portfolio";
      return <>
        {portfolio && <>
          <text y="43" fontSize="38" fontWeight="700">NodiFly · Context OS</text>
          <text y="88" fill={subtle} fontSize="21">Граф задач и AI-диспетчер для команды</text>
        </>}
        {["Задачи", "Связи", "Коммиты", "Релизы"].map((label, i) => (
          <g key={label} transform={`translate(${i * 188} ${portfolio ? 134 : 0})`}>
            <Panel w={174} h={116} />
            <text x="18" y="36" fill={subtle}>{label}</text>
            <text x="18" y="88" fontSize="36" fontWeight="700" fill={colors[i]}>{[48, 126, 92, 4][i]}</text>
          </g>
        ))}
        {portfolio ? <>
          <text y="315" fontWeight="600">Доказательства из графа</text>
          {["NF-38 · Граф", "PR #72 · API", "v1.4 · Релиз"].map((label, i) => (
            <g key={label} transform={`translate(${i * 225} 343)`}>
              <rect width="205" height="54" rx="27" fill={color} opacity=".12" />
              <text x="102" y="34" textAnchor="middle" fill={color}>{label}</text>
            </g>
          ))}
        </> : <>
          <Panel y={136} w={452} h={286} />
          <text x="22" y="179" fontWeight="600">Темп спринта</text>
          {[222, 268, 314, 360].map(y => <path key={y} d={`M24 ${y}h404`} stroke={border} />)}
          <path d="M24 356L90 326L150 340L220 261L280 287L362 240L428 212V390H24Z" fill={color} opacity=".1" />
          <path d="M24 356L90 326L150 340L220 261L280 287L362 240L428 212" fill="none" stroke={color} strokeWidth="6" strokeLinejoin="round" />
          <Panel x={470} y={136} w={268} h={286} />
          <text x="494" y="179" fontWeight="600">Готовность</text>
          <circle cx="604" cy="298" r="81" fill="none" stroke={muted} strokeWidth="18" />
          <circle cx="604" cy="298" r="81" fill="none" stroke={green} strokeWidth="18" strokeLinecap="round" strokeDasharray="397 510" transform="rotate(-90 604 298)" />
          <text x="604" y="310" fontWeight="700" fontSize="34" textAnchor="middle">78%</text>
        </>}
      </>;
    }
    case "board":
      return ["В планах", "В работе", "Готово"].map((label, i) => (
        <g key={label} transform={`translate(${i * 250} 0)`}>
          <rect width="238" height="426" rx="18" fill={muted} />
          <circle cx="22" cy="29" r="6" fill={colors[i]} />
          <text x="39" y="36" fontWeight="600">{label}</text>
          {tasks.slice(i * 2, i === 2 ? 7 : i * 2 + 2).map((task, j) => {
            const blocked = i === 1 && j === 0;
            return <g key={task} transform={`translate(10 ${55 + j * 123})`}>
              <Panel w={218} h={112} />
              <text x="15" y="27" fontFamily={mono} fill={subtle} fontSize="15">NF-{31 + i * 2 + j}</text>
              <text x="15" y="57" fontWeight="600">{task}</text>
              <rect x="15" y="72" width="90" height="27" rx="9" fill={blocked ? rose : colors[i]} opacity=".15" />
              <text x="60" y="91" fontSize="15" textAnchor="middle" fill={blocked ? rose : colors[i]}>{blocked ? "Блокер" : ["API", "UI", "Релиз"][i]}</text>
              <circle cx="188" cy="85" r="13" fill={colors[(i + j) % 4]} />
            </g>;
          })}
        </g>
      ));
    case "graph": {
      const positions = [[0, 68], [0, 264], [270, 10], [270, 166], [270, 322], [540, 68], [540, 264]];
      return <>
        {[[0, 2], [0, 3], [1, 3], [1, 4], [2, 5], [3, 5], [3, 6], [4, 6]].map(([a, b]) => {
          const [x, y] = positions[a];
          const [end, top] = positions[b];
          return <path key={`${a}-${b}`} d={`M${x + 196} ${y + 43} C${x + 240} ${y + 43} ${end - 44} ${top + 43} ${end} ${top + 43}`} stroke={a === 3 || b === 3 ? color : subtle} strokeWidth="3" fill="none" />;
        })}
        {positions.map(([x, y], i) => (
          <g key={tasks[i]} transform={`translate(${x} ${y})`}>
            {i === 3 && <rect x="-9" y="-9" width="214" height="104" rx="22" stroke={color} strokeWidth="3" strokeDasharray="7 5" fill="none" />}
            <Panel w={196} h={86} />
            <circle cx="21" cy="24" r="6" fill={colors[i % 4]} />
            <text x="36" y="30" fontFamily={mono} fontSize="16" fill={subtle}>NF-{31 + i}</text>
            <text x="15" y="63">{tasks[i]}</text>
          </g>
        ))}
      </>;
    }
    case "timeline":
      return <>
        <Panel w={738} h={426} />
        {Array.from({ length: 14 }, (_, i) => <g key={i} transform={`translate(${198 + i * 38} 0)`}>
          <text x="19" y="34" textAnchor="middle" fill={subtle} fontSize="16">{i + 1}</text>
          <path d="M0 48v360" stroke={border} />
        </g>)}
        {tasks.map((task, i) => <g key={task} transform={`translate(0 ${61 + 50 * i})`}>
          <text x="16" y="22">{task}</text>
          <rect x={198 + [0, 1, 3, 4, 7, 9, 12][i] * 38} width={[3, 4, 5, 4, 4, 4, 2][i] * 38} height="29" rx="9" fill={colors[Math.floor(i / 3)]} />
        </g>)}
        <path d="M483 44V415" stroke={rose} strokeWidth="3" />
      </>;
    case "brain":
      return <>
        <Panel w={454} h={325} /><Panel x={470} w={268} h={325} />
        <text x="22" y="43" fontWeight="600">Капсула контекста</text>
        <rect x="20" y="68" width="414" height="235" rx="12" fill={muted} />
        {["# NF-34 · Капсула AI", "status: in_progress", "depends_on: NF-33", "docs: context.md", "git: feat/capsule"].map((line, i) => (
          <text key={line} x="40" y={110 + i * 40} fontFamily={mono} fill={i ? ink : color}>{line}</text>
        ))}
        <text x="492" y="43" fontWeight="600">Параметры</text>
        {["Глубина · 2", "Модель · Deep", "Git + документы"].map((label, i) => <g key={label} transform={`translate(492 ${72 + i * 77})`}>
          <rect width="224" height="60" rx="10" fill={muted} /><text x="16" y="37">{label}</text>
        </g>)}
        <rect y="348" width="738" height="74" rx="16" fill={color} opacity=".16" />
        <text x="369" y="393" textAnchor="middle" fontWeight="600">▶　Запустить разбор</text>
      </>;
    case "integrations":
      return <>
        {["Gitea", "GitHub", "GitLab"].map((name, i) => <g key={name} transform={`translate(${i * 250} 0)`}>
          <Panel w={238} h={144} />
          <circle cx="40" cy="46" r="22" fill={colors[i]} opacity=".25" />
          <text x="40" y="53" textAnchor="middle">G</text>
          <text x="78" y="54" fontSize="25" fontWeight="600">{name}</text>
          <text x="22" y="113" fill={i === 2 ? subtle : green}>{i === 2 ? "+ Подключить" : "● Подключено"}</text>
        </g>)}
        <Panel y={166} w={738} h={260} />
        <text x="24" y="210" fontWeight="600">Доставки вебхуков</text>
        {["push · main", "pull_request · #72", "release · v1.4"].map((event, i) => <g key={event} transform={`translate(24 ${234 + i * 58})`}>
          <path d="M0 0H690" stroke={border} /><text y="38" fontFamily={mono}>{event}</text>
          <text x="414" y="38" fill={subtle}>NF-{34 + i}</text><text x="610" y="38" fill={green}>✓ 200</text>
        </g>)}
      </>;
  }
}

export function ProductShot({ kind, className }: ShotProps) {
  // Public proof screenshots carry the single brand ink, never a per-role hue.
  const color = "var(--accent-ink)";
  return (
    <svg aria-hidden="true" viewBox="0 0 960 600" className={cn("block h-auto w-full", className)} fill={ink} fontFamily="ui-sans-serif, system-ui, sans-serif" fontSize="18">
      <rect width="960" height="600" fill="var(--background)" />
      <path d="M0 0H170V600H0Z" fill={card} stroke={border} />
      <circle cx="29" cy="34" r="12" fill={color} />
      <text x="51" y="42" fontSize="23" fontWeight="700">NodiFly</text>
      {Object.entries(titles).map(([key, title], i) => <g key={key} transform={`translate(9 ${86 + i * 54})`}>
        {key === kind && <rect width="152" height="42" rx="11" fill={color} opacity=".16" />}
        <rect x="11" y="15" width="12" height="12" rx="3" fill={key === kind ? color : subtle} />
        <text x="34" y="27" fontSize="15" fill={key === kind ? ink : subtle}>{title}</text>
      </g>)}
      <path d="M170 68H960" stroke={border} />
      <text x="196" y="41" fill={subtle}>NF　/　{titles[kind]}</text>
      <rect x="653" y="14" width="214" height="40" rx="16" fill={muted} />
      <text x="671" y="40" fill={subtle} fontSize="16">Поиск　　　　 ⌘K</text>
      <circle cx="912" cy="34" r="21" fill={color} opacity=".24" /><text x="912" y="40" textAnchor="middle" fontSize="15">АМ</text>
      <text x="196" y="122" fontSize="31" fontWeight="700">{titles[kind]}</text>
      <g transform="translate(196 150)"><ScreenBody kind={kind} color={color} /></g>
    </svg>
  );
}

export function DeviceShot({ device, className, ...shot }: ShotProps & { device: "laptop" | "phone" }) {
  const id = useId();
  const phone = device === "phone";
  return (
    <svg aria-hidden="true" viewBox="0 0 960 640" className={cn("block h-auto w-full", className)}>
      <defs>
        <radialGradient id={`${id}-studio`}>
          <stop stopColor={card} /><stop offset="1" stopColor={muted} />
        </radialGradient>
        <linearGradient id={`${id}-metal`}>
          {[subtle, border, subtle, border, subtle].map((color, i) => <stop key={i} offset={i / 4} stopColor={color} />)}
        </linearGradient>
        <filter id={`${id}-shadow`} x="-40%" y="-20%" width="180%" height="150%">
          <feDropShadow dx="0" dy="18" stdDeviation="16" floodColor={ink} floodOpacity=".22" />
        </filter>
        <clipPath id={`${id}-screen`}>
          {phone ? <rect x="345" y="53" width="270" height="534" rx="35" /> : <rect x="96" y="76" width="768" height="480" rx="8" />}
        </clipPath>
      </defs>
      <rect width="960" height="640" fill={`url(#${id}-studio)`} />
      <g filter={`url(#${id}-shadow)`} fill={ink} stroke={`url(#${id}-metal)`} strokeWidth="5">
        {phone ? <rect x="334" y="42" width="292" height="556" rx="45" /> : <>
          <rect x="78" y="52" width="804" height="522" rx="26" />
          <path d="M77 570H883L938 583Q933 596 900 596H60Q27 596 22 583Z" fill={`url(#${id}-metal)`} />
        </>}
      </g>
      <g clipPath={`url(#${id}-screen)`}>
        <svg x={phone ? 186 : 96} y={phone ? 53 : 76} width={phone ? 854.4 : 768} height={phone ? 534 : 480}>
          <ProductShot {...shot} className="h-full" />
        </svg>
      </g>
      {phone ? <rect x="435" y="49" width="90" height="19" rx="9" fill={ink} /> : <>
        <circle cx="480" cy="65" r="4" fill={subtle} />
        <path d="M412 570H548Q546 580 535 580H425Q414 580 412 570" fill={subtle} />
      </>}
    </svg>
  );
}
