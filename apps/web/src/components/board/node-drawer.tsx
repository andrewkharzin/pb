"use client";

import { useEffect, useRef, useState } from "react";
import { MessagesSquare, X } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getOpenBlockers, priorityMeta, relationLabels, statusLabels, type DemoEdge, type DemoNode } from "@/lib/demo/data";
import { parentProgress, type Finding } from "@/lib/project/blueprint";

interface Props {
  node: DemoNode; subtasks: DemoNode[]; nodes: DemoNode[]; edges: DemoEdge[]; findings: Finding[];
  add?: boolean; onAdd: (title: string) => void; onEdit: (content: string) => void; onClose: () => void;
}

const tabs = ["Обзор", "Подзадачи", "Связи", "Документы", "Код", "Находки"];

export function NodeDrawer({ node, nodes, subtasks, edges, findings, add, onAdd, onEdit, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, select] = useState(add ? 1 : 0);
  const [title, setTitle] = useState("");
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const blockers = getOpenBlockers(node.id, nodes, edges);
  const links = edges.filter(e => e.sourceId === node.id || e.targetId === node.id);
  const label = (id: string) => nodes.find(t => t.id === id)?.key ?? id;
  const doc = node.content ?? node.summary;
  const pulseType = node.type === "doc" ? "doc" : node.type === "commit" || node.type === "merge_request" ? "commit" : "task";
  return <dialog ref={dialog} aria-labelledby="node-title" onCancel={onClose}
    onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-xl bg-card p-0 text-foreground backdrop:bg-foreground/25">
    <section className="min-h-full space-y-4 border-l border-border p-5 text-sm wrap-anywhere">
      <div className="flex flex-wrap items-center justify-between gap-2"><Badge>{node.key}</Badge><div className="flex items-center gap-2"><Button asChild variant="secondary" size="sm"><Link href={`/pulse?anchor=${pulseType}:${node.id}`}><MessagesSquare className="size-3.5" />Обсудить в Пульсе</Link></Button><Button variant="secondary" onClick={onClose} aria-label="Закрыть"><X /></Button></div></div>
      <h2 id="node-title" className="text-xl font-medium tracking-tight">{node.title}</h2>
      <div role="group" aria-label="Разделы задачи" className="flex flex-wrap gap-1">
        {tabs.map((text, i) => <button key={text} aria-pressed={tab === i} onClick={() => select(i)} className="rounded-lg border border-border px-2 py-2 text-xs aria-pressed:bg-surface-2 aria-pressed:text-accent-ink">{text}</button>)}
      </div>
      {tab === 0 && <>
        <p>{node.summary}</p>
        <p>{statusLabels[node.status]} · Приоритет: {priorityMeta[node.priority].label} · {node.assignee?.name ?? "Без исполнителя"}</p>
        <div className="flex flex-wrap gap-1">{node.tags.map(t => <Badge key={t}>{t}</Badge>)}</div>
        <p>Готовность: {subtasks.length ? parentProgress(subtasks).percent : node.progress}%</p>
        <p>Блокеры: {blockers.map(t => t.key).join(", ") || "нет"}</p>
      </>}
      {tab === 1 && <>
        {subtasks.map(t => <p key={t.id}>{t.key} · {t.title} · {statusLabels[t.status]}</p>)}
        <form className="space-y-2" onSubmit={e => { e.preventDefault(); if (title.trim()) { onAdd(title.trim()); setTitle(""); } }}>
          <input className="w-full rounded-lg border border-border bg-surface-2 p-3" aria-label="Название подзадачи" placeholder="Название подзадачи" value={title} onChange={e => setTitle(e.target.value)} />
          <Button type="submit" disabled={!title.trim()}>Добавить подзадачу</Button>
        </form>
      </>}
      {tab === 2 && (links.length ? links.map(e => <p key={e.id}>{label(e.sourceId)} → {relationLabels[e.relation]} → {label(e.targetId)}</p>) : "Нет связей")}
      {tab === 3 && <>
        <textarea className="min-h-44 w-full rounded-lg border border-border bg-surface-2 p-3 font-mono" aria-label="Документ Markdown" value={doc} onChange={e => onEdit(e.target.value)} />
        <h3 className="font-medium tracking-tight">Предпросмотр</h3>
        <div className="whitespace-pre-wrap">{doc.split("\n").map((line, i) => /^#+ /.test(line) ? <h4 className="text-lg font-medium tracking-tight" key={i}>{line.replace(/^#+ /, "")}</h4> : <p key={i}>{line.replace(/^[-*] /, "• ") || "\u00a0"}</p>)}</div>
      </>}
      {tab === 4 && <pre className="overflow-auto rounded-xl bg-surface-2 p-4 text-xs"><code>{node.git?.map(g => `${g.type}: ${g.label}`).join("\n") || "Связей с Git нет"}</code></pre>}
      {tab === 5 && (findings.length ? findings.map(f => <p key={f.id}><Badge variant={f.severity === "critical" || f.severity === "high" ? "rose" : "default"}>{f.severity}</Badge> {f.title} · {f.detail}</p>) : "Нет находок")}
    </section>
  </dialog>;
}
