"use client";

import Link from "next/link";
import { useState } from "react";
import { ImportFlow } from "@/components/import/import-flow";
import { openDeployGate } from "@/components/onboarding/deploy-gate";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { buildGenerationSteps, generatePlan } from "@/lib/onboarding/plan";
import { useOnboarding } from "@/lib/onboarding/store";
import { fromIdea, withInspection } from "@/lib/project/blueprint";
import { ServiceWizard } from "./service-wizard";

const modes = ["Идея", "Репозиторий", "Ссылка на сервис"];

export function IntakeHub() {
  const [mode, select] = useState(modes[0]);
  return <div className="space-y-4">
    <div role="group" aria-label="Источник проекта" className="flex flex-wrap gap-2">
      {modes.map(label => <Button key={label} aria-pressed={label === mode} variant={label === mode ? "default" : "secondary"} onClick={() => select(label)}>{label}</Button>)}
    </div>
    {mode === modes[0] ? <IdeaForm /> : mode === modes[1] ? <ImportFlow /> : <ServiceWizard />}
  </div>;
}

function IdeaForm() {
  const [idea, setIdea] = useState("");
  const [steps, setSteps] = useState<ReturnType<typeof buildGenerationSteps>>([]);
  const { savePlan } = useOnboarding();
  return <form className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6" onSubmit={event => {
    event.preventDefault();
    if (!idea.trim()) return;
    const plan = generatePlan(idea.trim());
    setSteps(buildGenerationSteps(plan));
    savePlan(withInspection(plan, fromIdea(idea, plan)));
  }}>
    <label htmlFor="idea" className="font-medium tracking-tight">Что хотите создать?</label>
    <textarea id="idea" required value={idea} placeholder="Например, приложение для записи на тренировки" onChange={e => { setIdea(e.target.value); setSteps([]); }} className="mt-3 block min-h-28 w-full rounded-lg border border-border bg-surface-2 p-3 text-sm" />
    {steps.length ? <div aria-live="polite" className="space-y-4">
      <Progress value={100} />
      {steps.map(step => <p className="text-sm" key={step.title}>{step.title} · <span className="text-muted-foreground">{step.detail}</span></p>)}
      <div className="flex flex-wrap gap-2"><Button asChild><Link href="/board">Открыть в канбане</Link></Button>
        <Button type="button" variant="secondary" onClick={openDeployGate}>Подключить и задеплоить</Button></div>
    </div> : <Button type="submit" disabled={!idea.trim()}>Создать план</Button>}
  </form>;
}
