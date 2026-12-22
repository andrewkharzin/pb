"use client";

import { useMemo, useState } from "react";
import {
  AtSign,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  Lock,
  MessageCircleQuestion,
  MessagesSquare,
  Plus,
  Reply,
  Search,
  Send,
  Signal,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Textarea } from "@/components/ui/textarea";
import {
  can,
  canWrite,
  entityTypeMeta,
  groupEntities,
  messageKindMeta,
  searchEntities,
  shortTime,
  threadKindMeta,
  truncateText,
  type PulseEntity,
  type PulseMessage,
  type PulseMessageKind,
  type PulseThread,
  type PulseThreadKind,
} from "@/lib/collab/model";
import { usePulse } from "@/lib/collab/store";
import { cn } from "@/lib/utils";
import { PulseAvatar, SectionTitle, ToneBadge, toneVariant } from "./pulse-shared";

const REACTION_PRESETS = ["👍", "✅", "🔥", "👀", "🤔"];

const kindIcons: Record<PulseThreadKind, typeof MessagesSquare> = {
  discussion: MessagesSquare,
  question: MessageCircleQuestion,
  decision: Sparkles,
  signal: Signal,
};

function EntityBadge({ entity }: { entity: PulseEntity }) {
  const meta = entityTypeMeta[entity.type];
  return (
    <ToneBadge tone={entity.tone ?? meta.tone}>
      {meta.label}
    </ToneBadge>
  );
}

function EntityPicker({
  anchor,
  onAnchorChange,
}: {
  anchor: PulseEntity;
  onAnchorChange: (key: string) => void;
}) {
  const { context } = usePulse();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const groups = useMemo(
    () => groupEntities(searchEntities(context, query)),
    [context, query],
  );

  function choose(key: string) {
    onAnchorChange(key);
    setOpen(false);
    setQuery("");
  }

  return (
    <Panel className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground/70">
            Объект обсуждения
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <EntityBadge entity={anchor} />
            <h2 className="min-w-0 text-base font-medium leading-5 tracking-tight text-foreground wrap-anywhere">
              {anchor.label}
            </h2>
          </div>
          {(anchor.path || anchor.meta) && (
            <p className="mt-1 font-mono text-[10px] text-muted-foreground wrap-anywhere">
              {[anchor.path, anchor.meta].filter(Boolean).join(" · ")}
            </p>
          )}
          {anchor.tags && anchor.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {anchor.tags.slice(0, 5).map((tag) => (
                <Badge key={tag} variant="default" className="text-[9px]">
                  #{tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
        >
          {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          Сменить объект
        </Button>
      </div>

      {open && (
        <div className="mt-3 rounded-xl border border-border bg-surface-2/50 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Задача, узел карты, файл, инсайт, коммит…"
              aria-label="Поиск сущности для обсуждения"
              className="pl-8"
            />
          </div>
          <div className="mt-3 max-h-72 space-y-3 overflow-y-auto pr-1">
            {groups.length === 0 && (
              <p className="py-4 text-center text-xs text-muted-foreground">
                Ничего не найдено. Попробуйте другой запрос.
              </p>
            )}
            {groups.map((group) => (
              <div key={group.type}>
                <p className="sticky top-0 bg-surface-2/95 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70 backdrop-blur">
                  {group.label} · {group.items.length}
                </p>
                <div className="mt-1 space-y-1">
                  {group.items.map((entity) => {
                    const active = entity.key === anchor.key;
                    return (
                      <button
                        key={entity.key}
                        type="button"
                        onClick={() => choose(entity.key)}
                        className={cn(
                          "flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors",
                          active
                            ? "border-accent-cyan/40 bg-accent-cyan/10"
                            : "border-transparent hover:border-border hover:bg-card",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 size-1.5 shrink-0 rounded-full",
                            entity.tone === "rose"
                              ? "bg-accent-rose"
                              : entity.tone === "amber"
                                ? "bg-accent-amber"
                                : entity.tone === "emerald"
                                  ? "bg-accent-emerald"
                                  : entity.tone === "violet"
                                    ? "bg-accent-violet"
                                    : "bg-accent-cyan",
                          )}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs text-foreground">
                            {entity.label}
                          </span>
                          {(entity.path || entity.meta) && (
                            <span className="block truncate font-mono text-[9px] text-muted-foreground">
                              {[entity.path, entity.meta].filter(Boolean).join(" · ")}
                            </span>
                          )}
                        </span>
                        {active && <Check className="mt-0.5 size-3 shrink-0 text-accent-cyan" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}

function MessageItem({
  message,
  thread,
}: {
  message: PulseMessage;
  thread: PulseThread;
}) {
  const { state, memberById, currentMember, toggleReaction, addMessage } = usePulse();
  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState("");
  const author = memberById(message.authorId);
  const parent = message.replyTo
    ? state.messages.find((item) => item.id === message.replyTo)
    : null;
  const parentAuthor = parent ? memberById(parent.authorId) : null;
  const write = canWrite(currentMember);
  const kindMeta = messageKindMeta[message.kind];

  if (message.kind === "system") {
    return (
      <li className="flex items-start gap-2 rounded-lg border border-dashed border-border bg-surface-2/40 px-3 py-2 text-[11px] text-muted-foreground">
        <Sparkles className="mt-0.5 size-3 shrink-0 text-accent-cyan" />
        <div className="min-w-0 flex-1">
          <p className="leading-5 wrap-anywhere">{message.body}</p>
          <p className="mt-0.5 font-mono text-[9px] text-muted-foreground/70">
            {shortTime(message.createdAt)} · системное событие
          </p>
        </div>
      </li>
    );
  }

  const reactionEntries = Object.entries(message.reactions);

  return (
    <li
      className={cn(
        "rounded-xl border p-3",
        message.kind === "decision"
          ? "border-accent-violet/30 bg-accent-violet/[0.05]"
          : message.kind === "signal"
            ? "border-accent-rose/25 bg-accent-rose/[0.04]"
            : message.kind === "question"
              ? "border-accent-amber/25 bg-accent-amber/[0.04]"
              : message.kind === "handoff"
                ? "border-accent-cyan/25 bg-accent-cyan/[0.04]"
                : "border-border bg-card",
      )}
    >
      {parent && (
        <p className="mb-2 border-l-2 border-border pl-2 text-[10px] text-muted-foreground">
          Ответ для {parentAuthor?.name ?? "системы"}: {truncateText(parent.body, 90)}
        </p>
      )}
      <div className="flex items-start gap-2.5">
        {author ? (
          <PulseAvatar member={author} size="sm" />
        ) : (
          <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-muted-foreground">
            <AtSign className="size-3" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-foreground">
              {author?.name ?? "Система"}
            </span>
            {author && (
              <span className="text-[10px] text-muted-foreground">
                {memberById(author.id)?.title}
              </span>
            )}
            {message.kind !== "message" && (
              <ToneBadge tone={kindMeta.tone} className="text-[9px]">
                {kindMeta.label}
              </ToneBadge>
            )}
            {message.decisionId && (
              <Badge variant="violet" className="text-[9px]">
                <Sparkles className="size-2.5" />
                резонирует
              </Badge>
            )}
            <span className="ml-auto font-mono text-[9px] text-muted-foreground/70">
              {shortTime(message.createdAt)}
            </span>
          </div>
          <p className="mt-1.5 text-[13px] leading-6 whitespace-pre-wrap text-foreground/90 wrap-anywhere">
            {message.body}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1">
            {REACTION_PRESETS.map((emoji) => {
              const users = message.reactions[emoji] ?? [];
              const active = users.includes(currentMember.id);
              if (!active && users.length === 0) {
                return (
                  <button
                    key={emoji}
                    type="button"
                    disabled={!write}
                    onClick={() => toggleReaction(message.id, emoji)}
                    title="Поставить реакцию"
                    className="rounded-md border border-transparent px-1.5 py-0.5 text-[11px] opacity-45 transition hover:border-border hover:bg-surface-2 hover:opacity-100 disabled:cursor-not-allowed disabled:hover:border-transparent disabled:hover:bg-transparent"
                  >
                    {emoji}
                  </button>
                );
              }
              return (
                <button
                  key={emoji}
                  type="button"
                  disabled={!write}
                  onClick={() => toggleReaction(message.id, emoji)}
                  aria-pressed={active}
                  title={users.map((id) => memberById(id)?.name ?? "?").join(", ")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] transition",
                    active
                      ? "border-accent-cyan/40 bg-accent-cyan/10 text-foreground"
                      : "border-border bg-surface-2/60 text-muted-foreground hover:border-border hover:text-foreground",
                  )}
                >
                  <span>{emoji}</span>
                  <span className="font-mono text-[9px]">{users.length}</span>
                </button>
              );
            })}
            {reactionEntries
              .filter(([emoji]) => !REACTION_PRESETS.includes(emoji))
              .map(([emoji, users]) => (
                <span
                  key={emoji}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-2/60 px-1.5 py-0.5 text-[11px]"
                >
                  {emoji} <span className="font-mono text-[9px]">{users.length}</span>
                </span>
              ))}
            {write && (
              <button
                type="button"
                onClick={() => setReplying((value) => !value)}
                className="ml-1 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-muted-foreground transition hover:bg-surface-2 hover:text-foreground"
              >
                <Reply className="size-3" />
                Ответить
              </button>
            )}
          </div>
          {replying && (
            <form
              className="mt-2 flex items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const id = addMessage(thread.id, replyText, "message", message.id);
                if (id) {
                  setReplyText("");
                  setReplying(false);
                }
              }}
            >
              <Input
                value={replyText}
                onChange={(event) => setReplyText(event.target.value)}
                placeholder={`Ответ ${author?.name ?? "коллеге"}…`}
                aria-label="Текст ответа"
                autoFocus
              />
              <Button type="submit" size="sm" disabled={!replyText.trim()}>
                <Send className="size-3" />
              </Button>
            </form>
          )}
        </div>
      </div>
    </li>
  );
}

function Conversation({
  thread,
}: {
  thread: PulseThread;
}) {
  const { state, currentMember, addMessage, resolveDecision } = usePulse();
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<PulseMessageKind>("message");
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [decisionTitle, setDecisionTitle] = useState(thread.title);
  const [decisionBody, setDecisionBody] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const messages = useMemo(
    () =>
      state.messages
        .filter((message) => message.threadId === thread.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [state.messages, thread.id],
  );
  const write = canWrite(currentMember);
  const canResolve = can(currentMember, "resolve_decisions");
  const author = state.members.find((member) => member.id === thread.createdBy);
  const activeDecisions = state.decisions.filter(
    (decision) =>
      decision.threadId === thread.id && decision.status === "active",
  );

  function submitMessage(event: React.FormEvent) {
    event.preventDefault();
    const id = addMessage(thread.id, body, kind);
    if (id) {
      setBody("");
    }
  }

  function submitDecision(event: React.FormEvent) {
    event.preventDefault();
    if (!decisionTitle.trim() || !decisionBody.trim()) return;
    const id = resolveDecision(
      thread.id,
      thread.anchor,
      decisionTitle,
      decisionBody,
    );
    if (id) {
      setDecisionOpen(false);
      setDecisionBody("");
      setNotice("Решение зафиксировано. Оно резонирует на связанные сущности карты.");
      window.setTimeout(() => setNotice(null), 4200);
    }
  }

  return (
    <Panel className="flex min-w-0 flex-col">
      <div className="border-b border-border p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <ToneBadge tone={threadKindMeta[thread.kind].tone}>
                {threadKindMeta[thread.kind].label}
              </ToneBadge>
              <Badge variant={thread.status === "resolved" ? "emerald" : "default"}>
                {thread.status === "resolved" ? "решено" : "открыта"}
              </Badge>
              <Badge variant="default" className="font-mono text-[9px]">
                {thread.anchor.key}
              </Badge>
            </div>
            <h3 className="mt-2 text-base font-medium leading-5 tracking-tight text-foreground wrap-anywhere">
              {thread.title}
            </h3>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Открыл(а) {author?.name ?? "участник"} · {shortTime(thread.createdAt)} ·{" "}
              {messages.filter((message) => message.kind !== "system").length} сообщений
            </p>
          </div>
          {canResolve && (
            <Button
              size="sm"
              variant={decisionOpen ? "secondary" : "default"}
              onClick={() => setDecisionOpen((value) => !value)}
            >
              <Sparkles className="size-3.5" />
              Решение
            </Button>
          )}
        </div>
        {activeDecisions.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-lg border border-accent-emerald/25 bg-accent-emerald/[0.06] px-2 py-1.5 text-[10px] text-accent-emerald">
            <CircleCheck className="size-3" />
            Действующее решение: {activeDecisions[0].title}
          </div>
        )}
      </div>

      {decisionOpen && canResolve && (
        <form
          onSubmit={submitDecision}
          className="space-y-2 border-b border-border bg-surface-2/40 p-4"
        >
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
            <Sparkles className="size-3.5 text-accent-violet" />
            Зафиксировать решение на «{thread.anchor.label}»
          </p>
          <p className="text-[10px] leading-4 text-muted-foreground">
            Решение появится в контексте связанных задач, узлов карты, файлов и
            коммитов — это и есть резонанс.
          </p>
          <Input
            value={decisionTitle}
            onChange={(event) => setDecisionTitle(event.target.value)}
            placeholder="Короткая формулировка решения"
            aria-label="Заголовок решения"
          />
          <Textarea
            value={decisionBody}
            onChange={(event) => setDecisionBody(event.target.value)}
            placeholder="Что решили, почему и что это меняет…"
            aria-label="Текст решения"
            className="min-h-20"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              size="sm"
              disabled={!decisionTitle.trim() || !decisionBody.trim()}
            >
              <Check className="size-3.5" />
              Зафиксировать и запустить резонанс
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setDecisionOpen(false)}
            >
              Отмена
            </Button>
          </div>
        </form>
      )}

      {notice && (
        <p
          role="status"
          className="border-b border-accent-emerald/20 bg-accent-emerald/[0.07] px-4 py-2 text-[11px] text-accent-emerald"
        >
          {notice}
        </p>
      )}

      <ul className="max-h-[560px] min-h-48 space-y-2.5 overflow-y-auto p-4">
        {messages.map((message) => (
          <MessageItem key={message.id} message={message} thread={thread} />
        ))}
      </ul>

      {!write ? (
        <div className="flex items-start gap-2 border-t border-border bg-surface-2/50 p-4 text-[11px] text-muted-foreground">
          <Lock className="mt-0.5 size-3.5 shrink-0" />
          <span>
            Вы смотрите как наблюдатель — читать нить можно, но писать,
            реагировать и голосовать нельзя. Переключите пользователя в шапке,
            чтобы примерить другую роль.
          </span>
        </div>
      ) : (
        <form onSubmit={submitMessage} className="border-t border-border p-4">
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            {(["message", "question", "signal"] as PulseMessageKind[]).map(
              (item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={kind === item}
                  onClick={() => setKind(item)}
                  className={cn(
                    "rounded-md border px-2 py-1 text-[10px] transition-colors",
                    kind === item
                      ? "border-accent-cyan/35 bg-accent-cyan/10 text-foreground"
                      : "border-border bg-surface-2/50 text-muted-foreground hover:text-foreground",
                  )}
                >
                  {messageKindMeta[item].label}
                </button>
              ),
            )}
            <span className="ml-auto text-[9px] text-muted-foreground/70">
              {messageKindMeta[kind].hint}
            </span>
          </div>
          <div className="flex items-end gap-2">
            <Textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder={
                kind === "question"
                  ? "Задайте вопрос команде…"
                  : kind === "signal"
                    ? "Опишите риск, аномалию или наблюдение…"
                    : "Напишите в нить…"
              }
              aria-label="Сообщение в нить"
              className="min-h-16"
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
            />
            <Button type="submit" size="sm" disabled={!body.trim()}>
              <Send className="size-3.5" />
              Отправить
            </Button>
          </div>
          <p className="mt-1.5 text-[9px] text-muted-foreground/70">
            ⌘/Ctrl + Enter — отправить · упомяните сущность через «Сменить объект»
          </p>
        </form>
      )}
    </Panel>
  );
}

export function PulseThreads({
  anchorKey,
  onAnchorChange,
  selectedThreadId,
  onSelectThread,
}: {
  anchorKey: string;
  onAnchorChange: (key: string) => void;
  selectedThreadId: string | null;
  onSelectThread: (id: string | null) => void;
}) {
  const { state, context, currentMember, addThread } = usePulse();
  const [scope, setScope] = useState<"anchor" | "all">("anchor");
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<PulseThreadKind>("discussion");

  const anchor = context.byKey[anchorKey] ?? context.entities[0];
  const write = canWrite(currentMember);

  const anchorThreads = useMemo(
    () =>
      state.threads
        .filter((thread) => thread.anchor.key === anchor.key)
        .sort((a, b) =>
          (b.lastMessageAt ?? b.createdAt).localeCompare(
            a.lastMessageAt ?? a.createdAt,
          ),
        ),
    [state.threads, anchor.key],
  );
  const allThreads = useMemo(
    () =>
      [...state.threads].sort((a, b) =>
        (b.lastMessageAt ?? b.createdAt).localeCompare(
          a.lastMessageAt ?? a.createdAt,
        ),
      ),
    [state.threads],
  );
  const visibleThreads = scope === "anchor" ? anchorThreads : allThreads;
  const selectedThread =
    state.threads.find((thread) => thread.id === selectedThreadId) ?? null;

  function submitThread(event: React.FormEvent) {
    event.preventDefault();
    const id = addThread(anchor, title, kind);
    if (id) {
      setTitle("");
      onSelectThread(id);
    }
  }

  function selectThread(thread: PulseThread) {
    if (thread.anchor.key !== anchor.key) onAnchorChange(thread.anchor.key);
    onSelectThread(thread.id);
  }

  return (
    <div className="min-w-0 space-y-4">
      <EntityPicker anchor={anchor} onAnchorChange={onAnchorChange} />

      <Panel className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionTitle
            icon={<MessagesSquare className="size-3.5 text-accent-cyan" />}
            title="Нити обсуждения"
            hint="Каждая нить привязана к сущности и живёт в её контексте"
          />
          <div className="inline-flex rounded-lg border border-border bg-surface-2/60 p-0.5">
            {(
              [
                ["anchor", `Объект · ${anchorThreads.length}`],
                ["all", `Все · ${state.threads.length}`],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={scope === value}
                onClick={() => setScope(value)}
                className={cn(
                  "rounded-md px-2 py-1 text-[10px] transition-colors",
                  scope === value
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {visibleThreads.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            Для «{anchor.label}» ещё нет нитей. Откройте первую — она станет
            контекстом для решений и эстафет.
          </p>
        ) : (
          <ul className="mt-3 space-y-1.5">
            {visibleThreads.map((thread) => {
              const Icon = kindIcons[thread.kind];
              const active = thread.id === selectedThreadId;
              const messageCount = state.messages.filter(
                (message) =>
                  message.threadId === thread.id && message.kind !== "system",
              ).length;
              return (
                <li key={thread.id}>
                  <button
                    type="button"
                    onClick={() => selectThread(thread)}
                    aria-pressed={active}
                    className={cn(
                      "flex w-full items-start gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors",
                      active
                        ? "border-accent-cyan/35 bg-accent-cyan/[0.06]"
                        : "border-border bg-surface-2/35 hover:bg-surface-2/70",
                    )}
                  >
                    <Icon
                      className={cn(
                        "mt-0.5 size-3.5 shrink-0",
                        toneVariant(threadKindMeta[thread.kind].tone) === "amber"
                          ? "text-accent-amber"
                          : toneVariant(threadKindMeta[thread.kind].tone) === "violet"
                            ? "text-accent-violet"
                            : toneVariant(threadKindMeta[thread.kind].tone) === "rose"
                              ? "text-accent-rose"
                              : "text-accent-cyan",
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground">
                          {thread.title}
                        </span>
                        {thread.status === "resolved" && (
                          <Badge variant="emerald" className="text-[9px]">
                            решено
                          </Badge>
                        )}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] text-muted-foreground">
                        <span>{threadKindMeta[thread.kind].label}</span>
                        <span>{messageCount} сообщ.</span>
                        <span className="font-mono">
                          {shortTime(thread.lastMessageAt ?? thread.createdAt)}
                        </span>
                        {scope === "all" && (
                          <span className="truncate text-muted-foreground/80">
                            · {thread.anchor.label}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {write ? (
          <form
            onSubmit={submitThread}
            className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3"
          >
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={`Новая нить вокруг «${truncateText(anchor.label, 36)}»…`}
              aria-label="Заголовок новой нити"
              className="min-w-40 flex-1"
            />
            <select
              value={kind}
              onChange={(event) =>
                setKind(event.target.value as PulseThreadKind)
              }
              aria-label="Тип нити"
              className="h-8 rounded-lg border border-input bg-transparent px-2 text-xs"
            >
              {(
                Object.keys(threadKindMeta) as PulseThreadKind[]
              ).map((item) => (
                <option key={item} value={item}>
                  {threadKindMeta[item].label}
                </option>
              ))}
            </select>
            <Button type="submit" size="sm" disabled={!title.trim()}>
              <Plus className="size-3.5" />
              Открыть нить
            </Button>
          </form>
        ) : (
          <p className="mt-3 flex items-center gap-1.5 border-t border-border pt-3 text-[10px] text-muted-foreground">
            <Lock className="size-3" />
            Наблюдатель не может открывать новые нити.
          </p>
        )}
      </Panel>

      {selectedThread ? (
        <Conversation key={selectedThread.id} thread={selectedThread} />
      ) : (
        <Panel className="p-8 text-center">
          <MessagesSquare className="mx-auto size-8 text-muted-foreground/50" />
          <h3 className="mt-3 text-sm font-medium text-foreground">
            Выберите нить или откройте новую
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-muted-foreground">
            Нить — это не просто чат. Она привязана к задаче, узлу карты, файлу
            или коммиту, а зафиксированное в ней решение резонирует на всё
            связанное.
          </p>
        </Panel>
      )}
    </div>
  );
}
