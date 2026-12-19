"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ServiceWizard() {
  const [ready, setReady] = useState(false);
  return <form onSubmit={e => { e.preventDefault(); setReady(true); }} className="space-y-4 rounded-xl border border-border bg-card p-5 text-sm">
    <h2 className="font-medium tracking-tight">Правила пассивного анализа</h2>
    <p className="text-muted-foreground">Только публичные страницы с соблюдением robots.txt и ограничением частоты запросов. Без попыток входа, обхода авторизации и эксплуатации уязвимостей.</p>
    <label className="block">Публичная ссылка на сервис
      <input className="mt-2 block w-full rounded-lg border border-border bg-surface-2 p-3" type="url" required pattern="https?://.+" placeholder="https://example.com" onChange={() => setReady(false)} />
    </label>
    <Button type="submit">Продолжить</Button>
    <p role="status" className="text-muted-foreground">{ready && "Адрес введён. "}В демо запросы не отправляются, отчёт и находки не создаются.</p>
  </form>;
}
