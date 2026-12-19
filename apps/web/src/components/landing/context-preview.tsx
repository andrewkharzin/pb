"use client";

import { ArrowRight, BrainCircuit, Check, Columns3, Lock, Network, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

const columns = [
  {
    name: "В работе",
    tasks: [
      { id: 12, title: "Оплата заказа", tag: "API", ai: true },
      { id: 14, title: "Выбор букета", tag: "UI" },
    ],
  },
  {
    name: "Проверка",
    tasks: [{ id: 15, title: "Чек на почту", tag: "NF-12", blocked: true }],
  },
  {
    name: "Готово",
    tasks: [
      { id: 10, title: "Каталог цветов", tag: "Дизайн" },
      { id: 11, title: "Корзина", tag: "UI" },
    ],
  },
];

function Board() {
  return (
    <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
      {columns.map(({ name, tasks }) => (
        <div key={name} className="space-y-2">
          <div className="flex items-center gap-1.5 py-1 text-[11px] font-medium sm:text-xs">
            <span className="size-1.5 rounded-full bg-muted-foreground/60" />{name}
            <span className="ml-auto hidden font-mono text-muted-foreground sm:block">{tasks.length}</span>
          </div>
          {tasks.map((task) => (
            <div key={task.id} id={`task-${task.id}`} className="scroll-mt-24 rounded-lg border border-border bg-card p-2 text-[10px] target:border-foreground/25 sm:p-3">
              <div className="flex items-center justify-between font-mono text-muted-foreground">
                NF-{task.id}
                {"ai" in task && <span className="flex items-center gap-0.5 text-accent-ink"><Sparkles aria-hidden size={11} />AI</span>}
                {name === "Готово" && <Check aria-hidden size={13} className="text-accent-emerald" />}
              </div>
              <p className="mt-2 min-h-8 text-[11px] leading-4 font-medium sm:text-[13px]">{task.title}</p>
              {"blocked" in task ? (
                <span className="mt-2 inline-flex items-center gap-1 rounded-md border border-accent-rose/25 bg-accent-rose/10 px-1.5 py-0.5 text-accent-rose">
                  <Lock aria-hidden size={10} /><span className="sr-only">Блокирует </span>{task.tag}
                </span>
              ) : (
                <span className="mt-2 inline-block rounded-md border border-border bg-surface-2 px-2 py-0.5 text-muted-foreground">{task.tag}</span>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

const nodes = [
  { x: 62, y: 43, label: "Каталог" },
  { x: 62, y: 191, label: "Букет" },
  { x: 210, y: 43, label: "Корзина", accent: true },
  { x: 210, y: 191, label: "Оплата" },
  { x: 378, y: 91, label: "Чек" },
];

function Graph() {
  return (
    <svg viewBox="0 0 440 240" className="h-64 w-full" role="img" aria-label="Каталог и выбор букета связаны с корзиной. Оплата связана с корзиной и блокирует отправку чека.">
      <path d="M62 43V191L210 43H62" fill="none" stroke="var(--muted-foreground)" strokeOpacity="0.45" />
      <path d="M210 43V191" stroke="var(--accent-ink)" strokeWidth="2" />
      <path d="M210 191H338Q378 191 378 151V122" fill="none" stroke="var(--accent-rose)" strokeWidth="3" />
      <path d="M370 124l8 -12 8 12Z" fill="var(--accent-rose)" />
      <text x="220" y="116" fill="var(--foreground)" className="font-mono text-sm">relates_to</text>
      <text x="282" y="181" fill="var(--accent-rose)" className="font-mono text-sm">blocks</text>
      {nodes.map(({ x, y, label, accent }) => (
        <g key={label} transform={`translate(${x} ${y})`}>
          <rect x="-55" y="-21" width="110" height="42" rx="10" fill="var(--card)" stroke={accent ? "var(--accent-ink)" : "var(--border)"} strokeWidth="2" />
          <text y="6" textAnchor="middle" fill="var(--foreground)" fontSize="17">{label}</text>
        </g>
      ))}
    </svg>
  );
}

function Dispatcher({ showBoard }: { showBoard: () => void }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 text-xs leading-5 sm:p-5 sm:text-sm">
      <p className="flex items-center gap-2 font-medium"><BrainCircuit aria-hidden className="size-5 text-muted-foreground" />Диспетчер блокеров</p>
      <p className="mt-3"><strong>Зачем</strong> · Не отправлять чек до оплаты.</p>
      <p className="mt-2 font-medium">Как</p>
      <ol className="list-inside list-decimal text-muted-foreground marker:text-muted-foreground/60">
        <li>Нашёл задачу об отправке чека.</li>
        <li>Проверил связь blocks с оплатой.</li>
        <li>Сверил статус оплаты на доске.</li>
      </ol>
      <p className="mt-3 border-t border-border pt-3 font-medium">Чек заблокирован: оплата в работе.</p>
      <div className="mt-1 flex gap-4 font-mono text-xs text-accent-ink">
        {[12, 15].map((id) => <a key={id} href={`#task-${id}`} onClick={showBoard} className="underline underline-offset-2">NF-{id}</a>)}
      </div>
    </div>
  );
}

const tabs = [
  { label: "Канбан", icon: Columns3 },
  { label: "Граф", icon: Network },
  { label: "Диспетчер", icon: BrainCircuit },
];

export function ContextPreview() {
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const [playing, setPlaying] = useState(false);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (pinned) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function sync() {
      if (motion.matches) setActive(0);
      setPlaying(!motion.matches && !document.hidden);
    }
    sync();
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [pinned]);

  function select(index: number) {
    setPinned(true);
    setActive(index);
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    let next = active;
    switch (event.key) {
      case "ArrowRight": next = (active + 1) % tabs.length; break;
      case "ArrowLeft": next = (active + tabs.length - 1) % tabs.length; break;
      case "Home": next = 0; break;
      case "End": next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    select(next);
    buttons.current[next]?.focus();
  }

  return (
    <figure className="mx-auto w-full min-w-0 max-w-xl" onFocus={() => setPinned(true)}>
      <div className="nf-elevation rounded-xl bg-surface-2 p-1.5">
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="flex items-center gap-3 p-3 sm:p-5">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-surface-2 text-muted-foreground"><Sparkles aria-hidden size={18} /></span>
            <div>
              <p className="text-sm font-medium">«Хочу магазин цветов с доставкой»</p>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">Идея <ArrowRight aria-hidden size={12} /> Генерация <ArrowRight aria-hidden size={12} /> <span className="inline-flex items-center gap-1 text-foreground/80"><span className="size-1.5 rounded-full bg-accent-emerald" />Проект готов</span></p>
            </div>
          </div>
          <div role="tablist" aria-label="Живой контекст" className="flex border-y border-border px-2 sm:px-4">
            {tabs.map(({ label, icon: Icon }, index) => (
              <button
                key={label} type="button" role="tab" id={`preview-tab-${index}`}
                ref={(node) => { buttons.current[index] = node; }}
                aria-selected={index === active} aria-controls={`preview-panel-${index}`}
                tabIndex={index === active ? 0 : -1}
                onClick={() => select(index)} onKeyDown={navigate}
                className="relative flex h-11 flex-1 items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground aria-selected:bg-surface-2 aria-selected:text-foreground sm:text-sm"
              >
                <Icon aria-hidden className="hidden size-4 sm:block" />{label}
                {index === active && (
                  <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-foreground/20">
                    {!pinned && (
                      <span className="nf-progress block h-full bg-foreground" style={{ animationPlayState: playing ? "running" : "paused" }}
                        onAnimationEnd={() => setActive((current) => (current + 1) % tabs.length)} />
                    )}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="grid rounded-b-xl bg-surface-2 p-2 sm:p-4">
            {tabs.map(({ label }, index) => (
              <div key={label} role="tabpanel" id={`preview-panel-${index}`} aria-labelledby={`preview-tab-${index}`}
                tabIndex={0} className={`col-start-1 row-start-1 min-w-0 ${active === index ? "visible" : "invisible"}`}>
                {index === 0 ? <Board /> : index === 1 ? <Graph /> : <Dispatcher showBoard={() => select(0)} />}
              </div>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="mt-4 text-center text-xs text-muted-foreground">NodiFly строит доску и граф из одного предложения</figcaption>
    </figure>
  );
}
