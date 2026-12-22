"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Eye,
  Handshake,
  Lock,
  MessagesSquare,
  Radio,
  RotateCcw,
  Sparkles,
  UserRound,
  Vote,
  Waves,
  X,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import {
  permissionMeta,
  presenceMeta,
  roleMeta,
  type PulsePresenceStatus,
} from "@/lib/collab/model";
import { usePulse } from "@/lib/collab/store";
import { cn } from "@/lib/utils";
import { PulsePeople } from "./pulse-people";
import { PulseSignals } from "./pulse-signals";
import { StatusDot, ToneBadge } from "./pulse-shared";
import { PulseThreads } from "./pulse-threads";

function PulseInviteBanner({ token }: { token: string }) {
  const { state, context, acceptInvite } = usePulse();
  const [dismissed, setDismissed] = useState(false);
  const [acceptedNow, setAcceptedNow] = useState(false);
  const invite = state.invites.find((item) => item.token === token);

  if (dismissed) return null;

  if (!invite) {
    return (
      <Panel className="flex flex-wrap items-center justify-between gap-3 border-accent-rose/25 p-4">
        <p className="text-xs text-muted-foreground">
          Приглашение по ссылке не найдено: возможно, оно отозвано или ссылка
          устарела.
        </p>
        <Button size="xs" variant="ghost" onClick={() => setDismissed(true)}>
          <X className="size-3" />
          Закрыть
        </Button>
      </Panel>
    );
  }

  return (
    <Panel className="border-accent-cyan/30 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-accent-cyan">
            Приглашение в проект
          </p>
          <h2 className="mt-1 text-sm font-medium text-foreground">
            {context.projectName}: {invite.name ?? invite.email}
          </h2>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {invite.email} · роль: {roleMeta[invite.role].label}
            {invite.status === "accepted"
              ? " · приглашение уже принято"
              : invite.status === "revoked"
                ? " · приглашение отозвано"
                : " · ожидает принятия"}
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            {invite.permissions.map((permission) => (
              <ToneBadge key={permission} tone={permissionMeta[permission].tone}>
                {permissionMeta[permission].label}
              </ToneBadge>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {invite.status === "pending" && (
            <Button
              size="sm"
              onClick={() => {
                acceptInvite(invite.id);
                setAcceptedNow(true);
              }}
            >
              <Check className="size-3.5" />
              Принять приглашение
            </Button>
          )}
          {(invite.status === "accepted" || acceptedNow) && (
            <Badge variant="emerald">
              <Check className="size-3" />
              принято
            </Badge>
          )}
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Скрыть приглашение"
            onClick={() => setDismissed(true)}
          >
            <X className="size-3.5" />
          </Button>
        </div>
      </div>
    </Panel>
  );
}

export function PulseClient() {
  const {
    hydrated,
    state,
    context,
    currentMember,
    switchUser,
    setPresence,
    resetPulse,
  } = usePulse();
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("invite");
  const anchorParam = searchParams.get("anchor");

  const defaultAnchor = context.byKey["project:main"]
    ? "project:main"
    : (context.entities[0]?.key ?? "project:main");

  const [anchorKey, setAnchorKey] = useState(defaultAnchor);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [anchorApplied, setAnchorApplied] = useState(false);

  useEffect(() => {
    if (!hydrated || anchorApplied) return;
    const target =
      anchorParam && context.byKey[anchorParam] ? anchorParam : defaultAnchor;
    setAnchorKey(target);
    const first = state.threads.find((thread) => thread.anchor.key === target);
    setSelectedThreadId(first?.id ?? null);
    setAnchorApplied(true);
  }, [
    hydrated,
    anchorApplied,
    anchorParam,
    defaultAnchor,
    context.byKey,
    state.threads,
  ]);

  function changeAnchor(key: string) {
    if (!context.byKey[key]) return;
    setAnchorKey(key);
    const first = state.threads
      .filter((thread) => thread.anchor.key === key)
      .sort((a, b) =>
        (b.lastMessageAt ?? b.createdAt).localeCompare(
          a.lastMessageAt ?? a.createdAt,
        ),
      )[0];
    setSelectedThreadId(first?.id ?? null);
  }

  const stats = useMemo(
    () => ({
      threads: state.threads.length,
      decisions: state.decisions.filter(
        (decision) => decision.status === "active",
      ).length,
      huddles: state.huddles.filter((huddle) => huddle.status === "open")
        .length,
      handoffs: state.handoffs.filter((handoff) => handoff.status === "pending")
        .length,
    }),
    [state.threads, state.decisions, state.huddles, state.handoffs],
  );

  const focusAnchor = context.byKey[anchorKey] ?? context.entities[0];

  if (!hydrated) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Загружаем пульс проекта…
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {inviteToken && <PulseInviteBanner token={inviteToken} />}

      <Panel className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground/70">
              <UserRound className="size-3" />
              Смотреть как
            </span>
            <select
              value={state.currentUserId}
              onChange={(event) => switchUser(event.target.value)}
              aria-label="Смотреть пульс от имени участника"
              className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-xs"
            >
              {state.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} — {roleMeta[member.role].label}
                </option>
              ))}
            </select>
            <ToneBadge tone={roleMeta[currentMember.role].tone}>
              {roleMeta[currentMember.role].label}
            </ToneBadge>
            <span className="hidden text-[10px] text-muted-foreground sm:inline">
              {roleMeta[currentMember.role].hint}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-2/50 p-0.5">
              {(
                Object.keys(presenceMeta) as PulsePresenceStatus[]
              ).map((status) => (
                <button
                  key={status}
                  type="button"
                  aria-pressed={currentMember.status === status}
                  onClick={() => setPresence(status)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] transition-colors",
                    currentMember.status === status
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <StatusDot status={status} className="size-1.5" />
                  {presenceMeta[status].label}
                </button>
              ))}
            </div>
            <Button
              size="xs"
              variant="secondary"
              onClick={() => setPresence("focus", anchorKey)}
              title="Поставить фокус на выбранную сущность"
            >
              <Radio className="size-3" />
              Фокус на «{focusAnchor.label.slice(0, 24)}»
            </Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => resetPulse()}
              title="Вернуть демо-состояние пульса"
            >
              <RotateCcw className="size-3" />
              Сбросить
            </Button>
          </div>
        </div>

        {currentMember.role === "observer" && (
          <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-border bg-surface-2/60 px-2.5 py-2 text-[10px] text-muted-foreground">
            <Eye className="mt-0.5 size-3 shrink-0" />
            Режим наблюдателя: пульс доступен только для чтения. Переключите
            «Смотреть как», чтобы проверить права другой роли.
          </p>
        )}
        {!roleMeta[currentMember.role].permissions.includes("resolve_decisions") &&
          currentMember.role !== "owner" &&
          currentMember.role !== "admin" &&
          currentMember.role !== "observer" && (
            <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-border bg-surface-2/60 px-2.5 py-2 text-[10px] text-muted-foreground">
              <Lock className="mt-0.5 size-3 shrink-0" />
              У роли «{roleMeta[currentMember.role].label}» нет права фиксировать
              решения — можно обсуждать, задавать вопросы, голосовать и
              передавать эстафету.
            </p>
          )}
      </Panel>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Нитей",
            value: stats.threads,
            icon: MessagesSquare,
            tone: "text-accent-cyan",
          },
          {
            label: "Активных решений",
            value: stats.decisions,
            icon: Sparkles,
            tone: "text-accent-violet",
          },
          {
            label: "Идущих кругов",
            value: stats.huddles,
            icon: Vote,
            tone: "text-accent-emerald",
          },
          {
            label: "Эстафет в ожидании",
            value: stats.handoffs,
            icon: Handshake,
            tone: "text-accent-amber",
          },
        ].map(({ label, value, icon: Icon, tone }) => (
          <Panel key={label} className="flex items-center gap-3 p-3.5">
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2",
                tone,
              )}
            >
              <Icon className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] text-muted-foreground">{label}</p>
              <p className="text-xl font-medium tabular-nums text-foreground">
                {value}
              </p>
            </div>
          </Panel>
        ))}
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <PulsePeople />
        </div>
        <div className="min-w-0">
          <PulseThreads
            anchorKey={anchorKey}
            onAnchorChange={changeAnchor}
            selectedThreadId={selectedThreadId}
            onSelectThread={setSelectedThreadId}
          />
        </div>
        <div className="min-w-0 lg:col-span-2 xl:col-span-1">
          <PulseSignals
            anchorKey={anchorKey}
            onAnchorChange={changeAnchor}
            selectedThreadId={selectedThreadId}
          />
        </div>
      </div>

      <Panel className="p-4">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <Waves className="size-3.5 text-accent-violet" />
          <span className="font-medium text-foreground">Как работает Пульс:</span>
          <span>
            нить на любой сущности → решение резонирует по связям графа → круг
            фиксирует коллективный выбор → эстафета передаёт контекст со
            статусом. Всё хранится в демо-режиме локально и готово к таблицам
            <span className="font-mono text-[10px] text-foreground/80">
              {" "}collab.*
            </span>
            .
          </span>
        </div>
      </Panel>
    </div>
  );
}
