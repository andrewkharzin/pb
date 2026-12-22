"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Boxes, Check, Database, FileText, Map as MapIcon, Monitor, Server, ShieldCheck, Smartphone } from "lucide-react";
import { openDeployGate } from "@/components/onboarding/deploy-gate";
import { ProjectMap } from "@/components/map/project-map";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { generatePlanFromRepo, type GeneratedPlan } from "@/lib/onboarding/plan";
import { useOnboarding } from "@/lib/onboarding/store";
import { fromRepo, withInspection } from "@/lib/project/blueprint";
import { analyzeRepo, parseRepoUrl, repoProfile, type RepoAnalysis } from "@/lib/repo/analyze";

const examples = ["nodifly/nodifly", "github.com/vercel/next.js", "gitlab.com/gitlab-org/gitlab", "acme/api"];
const providers = { github: "GitHub", gitlab: "GitLab", gitea: "Gitea", unknown: "Git" };
const icons = {
  frontend: Monitor, backend: Server, data: Database, infra: Boxes,
  mobile: Smartphone, docs: FileText, tests: ShieldCheck,
};
const panel = "min-w-0 rounded-xl border bg-card p-4 sm:p-6";
const buttonWidth = "w-full sm:w-auto";

type Stage = { step: "source" } | { step: "scanning" | "result"; analysis: RepoAnalysis };

export function ImportFlow() {
  const [stage, setStage] = useState<Stage>({ step: "source" });
  const [input, setInput] = useState("");
  const [invalid, setInvalid] = useState(false);
  const source = parseRepoUrl(input);

  useEffect(() => {
    if (stage.step !== "scanning") return;
    const timer = window.setTimeout(() => setStage({ ...stage, step: "result" }), 1800);
    return () => window.clearTimeout(timer);
  }, [stage]);

  if (stage.step === "scanning") {
    return (
      <section className={panel} role="status">
        <h2 className="font-medium tracking-tight">Строю карту проекта…</h2>
        <ul className="mt-4 space-y-3">
          {stage.analysis.areas.map((area, index) => (
            <li key={area.kind} className="nf-reveal flex items-center gap-2 text-sm motion-reduce:animate-none"
              style={{ animationDelay: `${index * 1400 / stage.analysis.areas.length}ms`, animationFillMode: "both" }}>
              <Check className="size-4 text-accent-emerald" />{area.label}
            </li>
          ))}
        </ul>
      </section>
    );
  }
  if (stage.step === "result") {
    return <Result analysis={stage.analysis} restart={() => setStage({ step: "source" })} />;
  }

  function change(value: string) {
    setInput(value);
    setInvalid(false);
  }

  return (
    <form className={`${panel} nf-page-in`} onSubmit={(event) => {
      event.preventDefault();
      if (!source) return setInvalid(true);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setStage({ step: reduced ? "result" : "scanning", analysis: analyzeRepo(source) });
    }}>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="repo" className="font-medium">Адрес репозитория</label>
        {source && <Badge variant="cyan">{providers[source.host]}</Badge>}
      </div>
      <p id="repo-hint" className="mt-1 text-sm text-muted-foreground">
        Это симуляция по названию, без доступа к коду. Образ заменит текущий план в этом браузере.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input id="repo" value={input} onChange={(event) => change(event.target.value)}
          placeholder="github.com/acme/shop или acme/shop" autoCapitalize="none" spellCheck={false}
          aria-invalid={invalid} aria-describedby={invalid ? "repo-error" : "repo-hint"}
          className="h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive sm:text-sm" />
        <Button type="submit" className={`${buttonWidth} h-10`}>Проанализировать</Button>
      </div>
      {invalid && <p id="repo-error" role="alert" className="mt-2 text-sm text-destructive">Укажите ссылку на репозиторий или пару владелец/название.</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        Примеры:
        {examples.map((example) => (
          <button key={example} type="button" onClick={() => change(example)}
            className="max-w-full cursor-pointer rounded-md border border-border bg-surface-2 px-3 py-1.5 wrap-anywhere text-muted-foreground transition-colors hover:border-foreground/15 hover:text-foreground">{example}</button>
        ))}
      </div>
    </form>
  );
}

function Result({ analysis, restart }: { analysis: RepoAnalysis; restart: () => void }) {
  const { savePlan } = useOnboarding();
  const [plan] = useState(() => {
    const generated = generatePlanFromRepo(repoProfile(analysis.source, analysis));
    return withInspection(generated, fromRepo(analysis, generated));
  });
  const saved = useRef(false);
  useEffect(() => {
    if (saved.current) return;
    saved.current = true;
    savePlan(plan);
  }, [plan, savePlan]);

  return (
    <div className="nf-page-in min-w-0 space-y-5">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="min-w-0 text-lg font-medium wrap-anywhere">Карта проекта · {plan.project.name}</h2>
          <Button variant="secondary" className={buttonWidth} onClick={restart}>Другой репозиторий</Button>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{analysis.summary}</p>
        <p className="mt-2 text-xs text-muted-foreground wrap-anywhere">{analysis.source.url} · Пример по адресу, без чтения файлов. <Link className="text-accent-ink underline" href="/audit">Находки ({plan.inspection?.findings.length})</Link></p>
        <div className="my-3 flex flex-wrap gap-2">
          {analysis.stack.map((tech) => <Badge key={tech} variant="cyan">{tech}</Badge>)}
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {analysis.areas.map((area) => {
            const Icon = icons[area.kind];
            return (
              <article key={area.kind} className="nf-work-card flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
                <h3 className="flex items-center gap-2 font-medium"><Icon className="size-5 shrink-0 text-foreground" />{area.label}</h3>
                <p className="text-sm text-muted-foreground">{area.summary}</p>
                <div className="flex flex-wrap gap-1.5">
                  {area.modules.map((module) => <Badge key={module}>{module}</Badge>)}
                </div>
                <div className="mt-auto flex justify-between text-xs text-muted-foreground">Уверенность <span>{area.confidence}%</span></div>
                <Progress value={area.confidence} />
              </article>
            );
          })}
        </div>
      </section>
      {plan.inspection?.map && (
        <section className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-lg font-medium">
                <MapIcon className="size-5 shrink-0 text-accent-ink" />
                Живая карта проекта
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Архитектурный атлас: модули, связи и маршруты. Включите «Симулятор удара», чтобы увидеть, что заденет изменение.
              </p>
            </div>
            <Button asChild variant="secondary" className={buttonWidth}>
              <Link href="/map">Открыть на весь экран</Link>
            </Button>
          </div>
          <ProjectMap map={plan.inspection.map} embedded />
        </section>
      )}
      <BoardPreview plan={plan} />
      <ControlPanel />
    </div>
  );
}

function BoardPreview({ plan }: { plan: GeneratedPlan }) {
  const { columns } = useOnboarding();
  const count = plan.tasks.length;
  return (
    <section className={panel}>
      <h2 className="font-medium">Образ проекта</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        В канбане и графе появятся {count} задач и {plan.edges.length} {plan.edges.length < 5 ? "связи" : "связей"}.
      </p>
      <div className="nf-no-scrollbar my-4 flex gap-2 overflow-x-auto" tabIndex={0}>
        {columns.map((column) => (
          <div key={column.key} className="min-w-40 flex-1 space-y-2 rounded-xl bg-surface-2 p-2 text-xs">
            <h3 className="flex items-center gap-2 font-medium"><span className={`size-2 rounded-full ${column.dotClass}`} />{column.label}</h3>
            {plan.tasks.filter((task) => task.status === column.key).map((task) => (
              <div key={task.id} className="rounded-lg border bg-card p-2 wrap-anywhere">{task.title}</div>
            ))}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild className={buttonWidth}><Link href="/board">Открыть в канбане</Link></Button>
        <Button asChild variant="secondary" className={buttonWidth}><Link href="/graph">Граф</Link></Button>
        <Button asChild variant="secondary" className={buttonWidth}><Link href="/timeline">Таймлайн</Link></Button>
      </div>
    </section>
  );
}

function ControlPanel() {
  const [enabled, setEnabled] = useState(false);
  return (
    <section className={panel}>
      <button type="button" role="switch" aria-checked={enabled} onClick={() => setEnabled(!enabled)}
        className="group flex w-full cursor-pointer items-center justify-between gap-3 text-left font-medium">
        Взять проект под управление
        <span className="w-10 shrink-0 rounded-full bg-muted p-1 ring-1 ring-border group-aria-checked:bg-primary">
          <span className="block size-4 rounded-full bg-foreground group-aria-checked:translate-x-4 group-aria-checked:bg-primary-foreground motion-safe:transition-transform" />
        </span>
      </button>
      {enabled ? (
        <div className="nf-reveal mt-4 space-y-2 rounded-xl border bg-surface-2 p-3 text-sm">
          <p>Автономность: диспетчеры блокеров, контекста и релиза</p>
          <p>Синхронизация: PR → Проверка, merge → Готово</p>
          <p>Guardrails: не закрывать задачу с открытым блокером</p>
          <Button className={`${buttonWidth} mt-2 h-auto whitespace-normal`} onClick={openDeployGate}>Подключить и задеплоить</Button>
        </div>
      ) : <p className="mt-2 text-sm text-muted-foreground">Сохранён только образ проекта.</p>}
    </section>
  );
}
