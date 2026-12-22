"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  CircleCheck,
  CircleX,
  Clock,
  GitMerge,
  Handshake,
  Lock,
  Plus,
  Radio,
  Sparkles,
  Timer,
  Vote,
  Waves,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Textarea } from "@/components/ui/textarea";
import {
  can,
  canWrite,
  decisionEchoes,
  decisionStatusMeta,
  decisionsForEntity,
  formatCountdown,
  roleMeta,
  shortTime,
  voteMeta,
  type PulseDecision,
  type PulseHandoffStatus,
} from "@/lib/collab/model";
import { usePulse } from "@/lib/collab/store";
import { cn } from "@/lib/utils";
import { SectionTitle, ToneBadge } from "./pulse-shared";

function HuddleTimer({ closesAt }: { closesAt: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const remaining = (new Date(closesAt).getTime() - now) / 1000;
  const expired = remaining <= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-mono text-[10px]",
        expired ? "text-accent-rose" : "text-accent-amber",
      )}
    >
      <Timer className="size-3" />
      {expired ? "время вышло" : formatCountdown(remaining)}
    </span>
  );
}

function DecisionCard({
  decision,
  relation,
  reason,
  onAnchorChange,
}: {
  decision: PulseDecision;
  relation: "direct" | "resonant";
  reason?: string;
  onAnchorChange: (key: string) => void;
}) {
  const { context, memberById } = usePulse();
  const [showEchoes, setShowEchoes] = useState(relation === "direct");
  const resolver = memberById(decision.resolvedBy);
  const echoes = useMemo(
    () => decisionEchoes(decision, context),
    [decision, context],
  );
  const statusMeta = decisionStatusMeta[decision.status];

  return (
    <li
      className={cn(
        "rounded-xl border p-3",
        relation === "direct"
          ? "border-accent-violet/35 bg-accent-violet/[0.06]"
          : "border-border bg-surface-2/45",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <ToneBadge tone={statusMeta.tone} className="text-[9px]">
              {relation === "direct" ? "действует здесь" : "резонирует"}
            </ToneBadge>
            <Badge variant="default" className="text-[9px]">
              {roleMeta[resolver?.role ?? "builder"].label}
            </Badge>
          </div>
          <p className="mt-1.5 text-xs font-medium leading-5 text-foreground wrap-anywhere">
            {decision.title}
          </p>
          <p className="mt-1 text-[10px] text-muted-foreground">
            {resolver?.name ?? "Участник"} · {shortTime(decision.resolvedAt)} ·{" "}
            <span className="font-mono">{decision.anchor.key}</span>
          </p>
          {relation === "resonant" && reason && (
            <p className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-accent-violet/20 bg-card px-1.5 py-0.5 text-[9px] text-accent-violet">
              <Waves className="size-2.5" />
              связь: {reason}
            </p>
          )}
        </div>
      </div>

      {relation === "direct" && (
        <div className="mt-2.5">
          <button
            type="button"
            onClick={() => setShowEchoes((value) => !value)}
            className="inline-flex items-center gap-1 text-[10px] font-medium text-accent-violet hover:underline"
          >
            <Waves className="size-3" />
            Резонанс: {echoes.length} связанных сущностей
          </button>
          {showEchoes && (
            <ul className="mt-1.5 space-y-1">
              {echoes.slice(0, 8).map((echo) => (
                <li key={echo.entity.key}>
                  <button
                    type="button"
                    onClick={() => onAnchorChange(echo.entity.key)}
                    className="flex w-full items-center gap-2 rounded-md border border-transparent px-1.5 py-1 text-left text-[10px] text-muted-foreground transition-colors hover:border-border hover:bg-card hover:text-foreground"
                  >
                    <span className="size-1 shrink-0 rounded-full bg-accent-violet" />
                    <span className="min-w-0 flex-1 truncate">
                      {echo.entity.label}
                    </span>
                    <span className="shrink-0 text-[9px] text-muted-foreground/70">
                      {echo.reason}
                    </span>
                    <ArrowRight className="size-2.5 shrink-0" />
                  </button>
                </li>
              ))}
              {echoes.length > 8 && (
                <li className="px-1.5 text-[9px] text-muted-foreground/70">
                  и ещё {echoes.length - 8} связанных сущностей
                </li>
              )}
              {echoes.length === 0 && (
                <li className="px-1.5 text-[9px] text-muted-foreground/70">
                  У сущности пока нет связей в графе — резонанс появится, когда
                  связи будут построены.
                </li>
              )}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}

function ResonancePanel({
  anchorKey,
  onAnchorChange,
}: {
  anchorKey: string;
  onAnchorChange: (key: string) => void;
}) {
  const { state, context } = usePulse();
  const anchor = context.byKey[anchorKey] ?? context.entities[0];
  const decisions = decisionsForEntity(anchorKey, state, context);
  const direct = decisions.filter((item) => item.relation === "direct");
  const resonant = decisions.filter((item) => item.relation === "resonant");
  const relations = context.relations[anchorKey] ?? [];
  const activeTotal = state.decisions.filter(
    (decision) => decision.status === "active",
  ).length;

  return (
    <Panel className="p-4">
      <SectionTitle
        icon={<Waves className="size-3.5 text-accent-violet" />}
        title="Резонанс решений"
        hint={`${activeTotal} активных решений в проекте · контекст выбранной сущности`}
      />
      <p className="mt-2 rounded-lg border border-border bg-surface-2/50 px-2.5 py-2 text-[10px] leading-4 text-muted-foreground">
        Решение, зафиксированное на одной сущности, автоматически звучит на
        связанных задачах, узлах карты, файлах и коммитах.
      </p>

      {decisions.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-border p-3 text-center text-[10px] leading-4 text-muted-foreground">
          На «{anchor.label}» пока нет действующих решений. Откройте нить и
          нажмите «Решение», если у вас есть право фиксировать решения.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {direct.map((item) => (
            <DecisionCard
              key={`${item.decision.id}-direct`}
              decision={item.decision}
              relation="direct"
              onAnchorChange={onAnchorChange}
            />
          ))}
          {resonant.map((item) => (
            <DecisionCard
              key={`${item.decision.id}-resonant`}
              decision={item.decision}
              relation="resonant"
              reason={item.reason}
              onAnchorChange={onAnchorChange}
            />
          ))}
        </ul>
      )}

      {relations.length > 0 && (
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
            Связи для резонанса
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {relations.slice(0, 8).map((relation) => {
              const entity = context.byKey[relation.key];
              if (!entity) return null;
              return (
                <button
                  key={relation.key}
                  type="button"
                  title={relation.reason}
                  onClick={() => onAnchorChange(relation.key)}
                  className="inline-flex max-w-full items-center gap-1 rounded-md border border-border bg-surface-2/50 px-1.5 py-1 text-[9px] text-muted-foreground transition-colors hover:border-accent-violet/30 hover:text-foreground"
                >
                  <span className="truncate">{entity.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </Panel>
  );
}

function HuddlesPanel({
  anchorKey,
  selectedThreadId,
}: {
  anchorKey: string;
  selectedThreadId: string | null;
}) {
  const {
    state,
    context,
    currentMember,
    memberById,
    startHuddle,
    joinHuddle,
    voteHuddle,
    closeHuddle,
    cancelHuddle,
  } = usePulse();
  const anchor = context.byKey[anchorKey] ?? context.entities[0];
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [agenda, setAgenda] = useState("");

  const canCall = can(currentMember, "call_huddle");
  const write = canWrite(currentMember);

  const huddles = useMemo(
    () =>
      [...state.huddles].sort((a, b) => {
        const order = { open: 0, closed: 1, cancelled: 2 } as const;
        const diff = order[a.status] - order[b.status];
        if (diff !== 0) return diff;
        return b.createdAt.localeCompare(a.createdAt);
      }),
    [state.huddles],
  );

  function openForm() {
    setTitle(`Круг: ${anchor.label}`);
    setAgenda("");
    setFormOpen(true);
  }

  function submitHuddle(event: React.FormEvent) {
    event.preventDefault();
    const id = startHuddle(anchor, title, agenda, selectedThreadId);
    if (id) {
      setFormOpen(false);
      setTitle("");
      setAgenda("");
    }
  }

  return (
    <Panel className="p-4">
      <SectionTitle
        icon={<Vote className="size-3.5 text-accent-emerald" />}
        title="Круги"
        hint="Синхронное голосование на сущности → решение или протокол"
        action={
          canCall ? (
            <Button size="xs" variant="secondary" onClick={openForm}>
              <Plus className="size-3" />
              Созвать
            </Button>
          ) : undefined
        }
      />

      {!canCall && (
        <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-border bg-surface-2/50 p-2 text-[10px] text-muted-foreground">
          <Lock className="mt-0.5 size-3 shrink-0" />
          Созывать круги могут архитекторы, администраторы и владелец.
        </p>
      )}

      {formOpen && canCall && (
        <form
          onSubmit={submitHuddle}
          className="mt-3 space-y-2 rounded-xl border border-accent-emerald/25 bg-accent-emerald/[0.04] p-3"
        >
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
            <Vote className="size-3.5 text-accent-emerald" />
            Круг на «{anchor.label}»
          </p>
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Вопрос круга"
            aria-label="Название круга"
          />
          <Textarea
            value={agenda}
            onChange={(event) => setAgenda(event.target.value)}
            placeholder="Повестка: что решаем и какие варианты рассматриваем…"
            aria-label="Повестка круга"
            className="min-h-16"
          />
          <div className="flex flex-wrap gap-1.5">
            <Button type="submit" size="sm" disabled={!title.trim()}>
              <Radio className="size-3.5" />
              Начать круг
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setFormOpen(false)}
            >
              Отмена
            </Button>
          </div>
          <p className="text-[9px] text-muted-foreground">
            Таймер — 5 минут. Если «за» больше «против», круг фиксирует решение
            и запускает резонанс.
          </p>
        </form>
      )}

      {huddles.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-border p-3 text-center text-[10px] text-muted-foreground">
          Кругов пока нет. Созовите круг, когда нужно быстро сойтись в решении.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {huddles.map((huddle) => {
            const creator = memberById(huddle.createdBy);
            const votes = Object.values(huddle.votes);
            const yes = votes.filter((vote) => vote === "yes").length;
            const no = votes.filter((vote) => vote === "no").length;
            const abstain = votes.filter((vote) => vote === "abstain").length;
            const myVote = huddle.votes[currentMember.id];
            const outcome = huddle.outcomeDecisionId
              ? state.decisions.find(
                  (decision) => decision.id === huddle.outcomeDecisionId,
                )
              : null;
            return (
              <li
                key={huddle.id}
                className={cn(
                  "rounded-xl border p-3",
                  huddle.status === "open"
                    ? "border-accent-emerald/30 bg-accent-emerald/[0.04]"
                    : "border-border bg-surface-2/35",
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={
                          huddle.status === "open"
                            ? "emerald"
                            : huddle.status === "closed"
                              ? "slate"
                              : "rose"
                        }
                      >
                        {huddle.status === "open"
                          ? "идёт"
                          : huddle.status === "closed"
                            ? outcome
                              ? "решено"
                              : "закрыт"
                            : "отменён"}
                      </Badge>
                      <span className="font-mono text-[9px] text-muted-foreground">
                        {huddle.anchor.label}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-medium leading-5 text-foreground wrap-anywhere">
                      {huddle.title}
                    </p>
                    {huddle.agenda && (
                      <p className="mt-1 text-[10px] leading-4 text-muted-foreground wrap-anywhere">
                        {huddle.agenda}
                      </p>
                    )}
                    <p className="mt-1 text-[9px] text-muted-foreground/80">
                      Созвал(а) {creator?.name ?? "участник"} ·{" "}
                      {shortTime(huddle.createdAt)}
                    </p>
                  </div>
                  {huddle.status === "open" && (
                    <HuddleTimer closesAt={huddle.closesAt} />
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[9px]">
                  <span className="rounded border border-accent-emerald/25 bg-accent-emerald/10 px-1.5 py-0.5 text-accent-emerald">
                    за {yes}
                  </span>
                  <span className="rounded border border-accent-rose/25 bg-accent-rose/10 px-1.5 py-0.5 text-accent-rose">
                    против {no}
                  </span>
                  <span className="rounded border border-border bg-surface-2 px-1.5 py-0.5 text-muted-foreground">
                    воздержались {abstain}
                  </span>
                  {Object.entries(huddle.votes).map(([userId, vote]) => (
                    <span
                      key={userId}
                      title={`${memberById(userId)?.name ?? userId}: ${voteMeta[vote].label}`}
                      className="inline-flex items-center gap-1 rounded border border-border bg-card px-1 py-0.5 text-[9px] text-muted-foreground"
                    >
                      {memberById(userId)?.initials ?? "?"} · {voteMeta[vote].label}
                    </span>
                  ))}
                </div>

                {outcome && (
                  <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-accent-violet/25 bg-accent-violet/[0.06] px-2 py-1.5 text-[10px] text-foreground">
                    <Sparkles className="mt-0.5 size-3 shrink-0 text-accent-violet" />
                    <span>
                      Решение: <span className="font-medium">{outcome.title}</span>
                    </span>
                  </p>
                )}

                {huddle.status === "open" && (
                  <div className="mt-2.5 space-y-2">
                    {write && (
                      <div className="flex flex-wrap gap-1.5">
                        {!myVote && (
                          <Button
                            size="xs"
                            variant="secondary"
                            onClick={() => joinHuddle(huddle.id)}
                          >
                            <Plus className="size-3" />
                            Присоединиться
                          </Button>
                        )}
                        {(["yes", "no", "abstain"] as const).map((vote) => (
                          <Button
                            key={vote}
                            size="xs"
                            variant={myVote === vote ? "default" : "outline"}
                            onClick={() => voteHuddle(huddle.id, vote)}
                          >
                            {voteMeta[vote].label}
                          </Button>
                        ))}
                      </div>
                    )}
                    {canCall && (
                      <div className="flex flex-wrap gap-1.5 border-t border-border pt-2">
                        <Button
                          size="xs"
                          onClick={() => closeHuddle(huddle.id)}
                        >
                          <CircleCheck className="size-3" />
                          {yes > no && yes > 0
                            ? "Закрыть и зафиксировать решение"
                            : "Закрыть круг"}
                        </Button>
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => cancelHuddle(huddle.id)}
                        >
                          <CircleX className="size-3" />
                          Отменить
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

const handoffStatusMeta: Record<
  PulseHandoffStatus,
  { label: string; tone: "amber" | "emerald" | "rose" | "slate" }
> = {
  pending: { label: "ждёт ответа", tone: "amber" },
  accepted: { label: "принята", tone: "emerald" },
  declined: { label: "отклонена", tone: "rose" },
  done: { label: "завершена", tone: "slate" },
};

function HandoffsPanel({
  anchorKey,
  selectedThreadId,
}: {
  anchorKey: string;
  selectedThreadId: string | null;
}) {
  const {
    state,
    context,
    currentMember,
    memberById,
    createHandoff,
    setHandoffStatus,
  } = usePulse();
  const anchor = context.byKey[anchorKey] ?? context.entities[0];
  const [toId, setToId] = useState("");
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const canHandoff = can(currentMember, "handoff");
  const recipients = state.members.filter(
    (member) => member.id !== currentMember.id && member.role !== "observer",
  );

  const handoffs = useMemo(
    () =>
      [...state.handoffs].sort((a, b) => {
        const order = { pending: 0, accepted: 1, done: 2, declined: 3 } as const;
        const diff = order[a.status] - order[b.status];
        if (diff !== 0) return diff;
        return b.createdAt.localeCompare(a.createdAt);
      }),
    [state.handoffs],
  );

  function submitHandoff(event: React.FormEvent) {
    event.preventDefault();
    const target = toId || recipients[0]?.id || "";
    const id = createHandoff(anchor, target, note, selectedThreadId);
    if (id) {
      setNote("");
      setNotice("Эстафета создана: контекст и нить прикреплены, получатель увидит запрос.");
      window.setTimeout(() => setNotice(null), 3800);
    }
  }

  return (
    <Panel className="p-4">
      <SectionTitle
        icon={<Handshake className="size-3.5 text-accent-cyan" />}
        title="Эстафета контекста"
        hint="Передача сущности коллеге с подтверждением и историей в нити"
      />

      {canHandoff ? (
        <form
          onSubmit={submitHandoff}
          className="mt-3 space-y-2 rounded-xl border border-border bg-surface-2/40 p-3"
        >
          <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <GitMerge className="size-3" />
            Передать «{anchor.label}»
          </p>
          <select
            value={toId || recipients[0]?.id || ""}
            onChange={(event) => setToId(event.target.value)}
            aria-label="Кому передать эстафету"
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-xs"
          >
            {recipients.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name} · {roleMeta[member.role].label}
              </option>
            ))}
          </select>
          <Textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Что важно знать и что нужно сделать дальше…"
            aria-label="Комментарий к эстафете"
            className="min-h-14"
          />
          <Button
            type="submit"
            size="sm"
            className="w-full"
            disabled={!note.trim() || recipients.length === 0}
          >
            <Handshake className="size-3.5" />
            Передать эстафету
          </Button>
          {notice && (
            <p role="status" className="text-[10px] text-accent-emerald">
              {notice}
            </p>
          )}
        </form>
      ) : (
        <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-border bg-surface-2/50 p-2 text-[10px] text-muted-foreground">
          <Lock className="mt-0.5 size-3 shrink-0" />
          Передавать эстафету могут разработчики, архитекторы, администраторы и
          владелец.
        </p>
      )}

      {handoffs.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-border p-3 text-center text-[10px] text-muted-foreground">
          Эстафет пока нет. Передайте контекст, чтобы не терять договорённости
          между сменами и ролями.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {handoffs.map((handoff) => {
            const from = memberById(handoff.fromId);
            const to = memberById(handoff.toId);
            const meta = handoffStatusMeta[handoff.status];
            const isRecipient = handoff.toId === currentMember.id;
            const isSender = handoff.fromId === currentMember.id;
            return (
              <li
                key={handoff.id}
                className={cn(
                  "rounded-xl border p-3",
                  handoff.status === "pending" && isRecipient
                    ? "border-accent-cyan/35 bg-accent-cyan/[0.05]"
                    : "border-border bg-surface-2/35",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-foreground">
                    <span className="font-medium">{from?.name ?? "?"}</span>
                    <ArrowRight className="mx-1 inline size-3 text-muted-foreground" />
                    <span className="font-medium">{to?.name ?? "?"}</span>
                  </p>
                  <Badge variant={meta.tone} className="text-[9px]">
                    {meta.label}
                  </Badge>
                </div>
                <p className="mt-1 font-mono text-[9px] text-muted-foreground">
                  {handoff.anchor.label} · {shortTime(handoff.createdAt)}
                </p>
                <p className="mt-1.5 text-[11px] leading-5 text-foreground/85 wrap-anywhere">
                  {handoff.note}
                </p>
                {handoff.status === "pending" && isRecipient && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Button
                      size="xs"
                      onClick={() => setHandoffStatus(handoff.id, "accepted")}
                    >
                      <Check className="size-3" />
                      Принять
                    </Button>
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => setHandoffStatus(handoff.id, "declined")}
                    >
                      <X className="size-3" />
                      Отклонить
                    </Button>
                  </div>
                )}
                {handoff.status === "accepted" && (isRecipient || isSender) && (
                  <div className="mt-2">
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => setHandoffStatus(handoff.id, "done")}
                    >
                      <Check className="size-3" />
                      Завершить
                    </Button>
                  </div>
                )}
                {handoff.status === "pending" && isSender && (
                  <p className="mt-2 inline-flex items-center gap-1 text-[9px] text-muted-foreground">
                    <Clock className="size-3" />
                    Ожидает подтверждения получателя
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

export function PulseSignals({
  anchorKey,
  onAnchorChange,
  selectedThreadId,
}: {
  anchorKey: string;
  onAnchorChange: (key: string) => void;
  selectedThreadId: string | null;
}) {
  return (
    <div className="space-y-4">
      <ResonancePanel anchorKey={anchorKey} onAnchorChange={onAnchorChange} />
      <HuddlesPanel
        anchorKey={anchorKey}
        selectedThreadId={selectedThreadId}
      />
      <HandoffsPanel
        anchorKey={anchorKey}
        selectedThreadId={selectedThreadId}
      />
    </div>
  );
}
