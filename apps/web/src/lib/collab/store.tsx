"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useOnboarding } from "@/lib/onboarding/store";
import {
  buildPulseContext,
  can,
  canWrite,
  colorFor,
  createInitialPulseState,
  initialsFrom,
  truncateText,
  type PulseContext,
  type PulseDecisionStatus,
  type PulseEntity,
  type PulseHandoffStatus,
  type PulseInvite,
  type PulseMember,
  type PulseMessage,
  type PulseMessageKind,
  type PulsePermission,
  type PulsePresenceStatus,
  type PulseRole,
  type PulseState,
  type PulseThread,
  type PulseThreadKind,
  type PulseVote,
} from "./model";

const STORAGE_KEY = "nf-pulse-v1";

function nowIso() {
  return new Date().toISOString();
}

let idCounter = 0;
function newId(prefix: string) {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

function readStoredState(projectKey: string): PulseState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PulseState;
    if (
      !parsed ||
      parsed.version !== 1 ||
      parsed.projectKey !== projectKey ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.threads) ||
      !Array.isArray(parsed.messages) ||
      !Array.isArray(parsed.decisions) ||
      !Array.isArray(parsed.huddles) ||
      !Array.isArray(parsed.handoffs) ||
      !Array.isArray(parsed.invites)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function appendMessage(
  state: PulseState,
  threadId: string,
  draft: Omit<PulseMessage, "id" | "threadId" | "createdAt" | "reactions"> & {
    reactions?: Record<string, string[]>;
  },
): { state: PulseState; message: PulseMessage } {
  const createdAt = nowIso();
  const message: PulseMessage = {
    ...draft,
    id: newId("m"),
    threadId,
    createdAt,
    reactions: draft.reactions ?? {},
  };
  return {
    state: {
      ...state,
      messages: [...state.messages, message],
      threads: state.threads.map((thread) =>
        thread.id === threadId
          ? { ...thread, lastMessageAt: createdAt }
          : thread,
      ),
    },
    message,
  };
}

function ensureThread(
  state: PulseState,
  anchor: PulseEntity,
  authorId: string,
  title: string,
  kind: PulseThreadKind = "discussion",
): { state: PulseState; thread: PulseThread } {
  const existing = state.threads.find(
    (thread) => thread.anchor.key === anchor.key && thread.status === "open",
  );
  if (existing) return { state, thread: existing };
  const createdAt = nowIso();
  const thread: PulseThread = {
    id: newId("t"),
    anchor,
    title: truncateText(title, 150),
    kind,
    status: "open",
    createdBy: authorId,
    createdAt,
    lastMessageAt: createdAt,
  };
  return { state: { ...state, threads: [thread, ...state.threads] }, thread };
}

type PulseStoreValue = {
  hydrated: boolean;
  state: PulseState;
  context: PulseContext;
  currentMember: PulseMember;
  memberById: (id: string | null | undefined) => PulseMember | null;
  switchUser: (userId: string) => void;
  setPresence: (status: PulsePresenceStatus, focusKey?: string | null) => void;
  joinFocus: (memberId: string) => void;
  addThread: (
    anchor: PulseEntity,
    title: string,
    kind: PulseThreadKind,
  ) => string | null;
  addMessage: (
    threadId: string,
    body: string,
    kind?: PulseMessageKind,
    replyTo?: string,
  ) => string | null;
  toggleReaction: (messageId: string, emoji: string) => void;
  resolveDecision: (
    threadId: string,
    anchor: PulseEntity,
    title: string,
    body: string,
  ) => string | null;
  setDecisionStatus: (decisionId: string, status: PulseDecisionStatus) => void;
  startHuddle: (
    anchor: PulseEntity,
    title: string,
    agenda: string,
    threadId?: string | null,
  ) => string | null;
  joinHuddle: (huddleId: string) => void;
  voteHuddle: (huddleId: string, vote: PulseVote) => void;
  closeHuddle: (huddleId: string) => void;
  cancelHuddle: (huddleId: string) => void;
  createHandoff: (
    anchor: PulseEntity,
    toId: string,
    note: string,
    threadId?: string | null,
  ) => string | null;
  setHandoffStatus: (handoffId: string, status: PulseHandoffStatus) => void;
  createInvite: (
    email: string,
    name: string,
    role: PulseRole,
    permissions: PulsePermission[],
  ) => PulseInvite | null;
  acceptInvite: (inviteId: string) => void;
  revokeInvite: (inviteId: string) => void;
  updateMember: (
    memberId: string,
    role: PulseRole,
    permissions: PulsePermission[],
  ) => void;
  removeMember: (memberId: string) => void;
  resetPulse: () => void;
};

const PulseStoreContext = createContext<PulseStoreValue | null>(null);

export function PulseProvider({ children }: { children: React.ReactNode }) {
  const { plan, hydrated: planHydrated } = useOnboarding();
  const context = useMemo(() => buildPulseContext(plan), [plan]);
  const [state, setState] = useState<PulseState>(() =>
    createInitialPulseState(context),
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (!planHydrated) return;
    const stored = readStoredState(context.projectKey);
    setState(stored ?? createInitialPulseState(context));
    setHydrated(true);
    // Контекст пересчитывается при смене плана; хранилище перечитываем по ключу проекта.
  }, [planHydrated, context]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // private mode — состояние останется только в памяти
    }
  }, [state, hydrated]);

  const currentMember = useMemo(() => {
    return (
      state.members.find((member) => member.id === state.currentUserId) ??
      state.members[0]
    );
  }, [state.members, state.currentUserId]);

  const memberById = useCallback(
    (id: string | null | undefined) =>
      id ? (state.members.find((member) => member.id === id) ?? null) : null,
    [state.members],
  );

  const switchUser = useCallback((userId: string) => {
    setState((current) => ({ ...current, currentUserId: userId }));
  }, []);

  const setPresence = useCallback(
    (status: PulsePresenceStatus, focusKey?: string | null) => {
      setState((current) => ({
        ...current,
        members: current.members.map((member) =>
          member.id === current.currentUserId
            ? {
                ...member,
                status,
                focusKey:
                  focusKey === undefined ? member.focusKey : focusKey,
                lastSeenMin: 0,
              }
            : member,
        ),
      }));
    },
    [],
  );

  const joinFocus = useCallback((memberId: string) => {
    setState((current) => {
      const target = current.members.find((member) => member.id === memberId);
      if (!target?.focusKey) return current;
      return {
        ...current,
        members: current.members.map((member) =>
          member.id === current.currentUserId
            ? {
                ...member,
                status: "focus",
                focusKey: target.focusKey,
                lastSeenMin: 0,
              }
            : member,
        ),
      };
    });
  }, []);

  const addThread = useCallback(
    (anchor: PulseEntity, title: string, kind: PulseThreadKind) => {
      const trimmed = title.trim();
      if (!trimmed) return null;
      if (!canWrite(currentMember)) return null;
      const createdAt = nowIso();
      const thread: PulseThread = {
        id: newId("t"),
        anchor,
        title: truncateText(trimmed, 150),
        kind,
        status: "open",
        createdBy: currentMember.id,
        createdAt,
        lastMessageAt: createdAt,
      };
      setState((current) => ({
        ...current,
        threads: [thread, ...current.threads],
        messages: [
          ...current.messages,
          {
            id: newId("m"),
            threadId: thread.id,
            authorId: null,
            kind: "system",
            body: `Нить открыта вокруг «${anchor.label}».`,
            createdAt,
            reactions: {},
          },
        ],
      }));
      return thread.id;
    },
    [currentMember],
  );

  const addMessage = useCallback(
    (
      threadId: string,
      body: string,
      kind: PulseMessageKind = "message",
      replyTo?: string,
    ) => {
      const trimmed = body.trim();
      if (!trimmed) return null;
      if (!canWrite(currentMember)) return null;
      const thread = state.threads.find((item) => item.id === threadId);
      if (!thread) return null;
      const createdAt = nowIso();
      const message: PulseMessage = {
        id: newId("m"),
        threadId,
        authorId: currentMember.id,
        kind: kind === "system" ? "message" : kind,
        body: trimmed,
        createdAt,
        replyTo,
        reactions: {},
      };
      setState((current) => ({
        ...current,
        messages: [...current.messages, message],
        threads: current.threads.map((item) =>
          item.id === threadId ? { ...item, lastMessageAt: createdAt } : item,
        ),
      }));
      return message.id;
    },
    [currentMember, state.threads],
  );

  const toggleReaction = useCallback(
    (messageId: string, emoji: string) => {
      if (!canWrite(currentMember)) return;
      setState((current) => ({
        ...current,
        messages: current.messages.map((message) => {
          if (message.id !== messageId) return message;
          const users = message.reactions[emoji] ?? [];
          const has = users.includes(current.currentUserId);
          const nextUsers = has
            ? users.filter((id) => id !== current.currentUserId)
            : [...users, current.currentUserId];
          const reactions = { ...message.reactions };
          if (nextUsers.length) reactions[emoji] = nextUsers;
          else delete reactions[emoji];
          return { ...message, reactions };
        }),
      }));
    },
    [currentMember],
  );

  const resolveDecision = useCallback(
    (
      threadId: string,
      anchor: PulseEntity,
      title: string,
      body: string,
    ) => {
      const trimmedTitle = title.trim();
      const trimmedBody = body.trim();
      if (!trimmedTitle || !trimmedBody) return null;
      if (!can(currentMember, "resolve_decisions")) return null;
      const createdAt = nowIso();
      const decisionId = newId("d");
      const message: PulseMessage = {
        id: newId("m"),
        threadId,
        authorId: currentMember.id,
        kind: "decision",
        body: trimmedBody,
        createdAt,
        decisionId,
        reactions: {},
      };
      setState((current) => ({
        ...current,
        messages: [...current.messages, message],
        decisions: [
          {
            id: decisionId,
            threadId,
            messageId: message.id,
            anchor,
            title: truncateText(trimmedTitle, 190),
            status: "active",
            resolvedBy: currentMember.id,
            resolvedAt: createdAt,
          },
          ...current.decisions.map((decision) =>
            decision.anchor.key === anchor.key && decision.status === "active"
              ? { ...decision, status: "superseded" as const }
              : decision,
          ),
        ],
        threads: current.threads.map((thread) =>
          thread.id === threadId
            ? { ...thread, status: "resolved", lastMessageAt: createdAt }
            : thread,
        ),
      }));
      return decisionId;
    },
    [currentMember],
  );

  const setDecisionStatus = useCallback(
    (decisionId: string, status: PulseDecisionStatus) => {
      if (!can(currentMember, "resolve_decisions")) return;
      setState((current) => ({
        ...current,
        decisions: current.decisions.map((decision) =>
          decision.id === decisionId ? { ...decision, status } : decision,
        ),
      }));
    },
    [currentMember],
  );

  const startHuddle = useCallback(
    (
      anchor: PulseEntity,
      title: string,
      agenda: string,
      threadId?: string | null,
    ) => {
      const trimmedTitle = title.trim();
      if (!trimmedTitle) return null;
      if (!can(currentMember, "call_huddle")) return null;
      const createdAt = nowIso();
      const huddleId = newId("hd");
      setState((current) => ({
        ...current,
        huddles: [
          {
            id: huddleId,
            threadId: threadId ?? null,
            anchor,
            title: truncateText(trimmedTitle, 150),
            agenda: agenda.trim(),
            status: "open",
            createdBy: currentMember.id,
            createdAt,
            closesAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
            votes: {},
          },
          ...current.huddles,
        ],
      }));
      return huddleId;
    },
    [currentMember],
  );

  const joinHuddle = useCallback(
    (huddleId: string) => {
      if (!canWrite(currentMember)) return;
      setState((current) => ({
        ...current,
        huddles: current.huddles.map((huddle) =>
          huddle.id === huddleId && !(current.currentUserId in huddle.votes)
            ? {
                ...huddle,
                votes: { ...huddle.votes, [current.currentUserId]: "abstain" },
              }
            : huddle,
        ),
      }));
    },
    [currentMember],
  );

  const voteHuddle = useCallback(
    (huddleId: string, vote: PulseVote) => {
      if (!canWrite(currentMember)) return;
      setState((current) => ({
        ...current,
        huddles: current.huddles.map((huddle) =>
          huddle.id === huddleId && huddle.status === "open"
            ? {
                ...huddle,
                votes: { ...huddle.votes, [current.currentUserId]: vote },
              }
            : huddle,
        ),
      }));
    },
    [currentMember],
  );

  const closeHuddle = useCallback(
    (huddleId: string) => {
      if (!can(currentMember, "call_huddle")) return;
      setState((current) => {
        const huddle = current.huddles.find((item) => item.id === huddleId);
        if (!huddle || huddle.status !== "open") return current;
        const closedAt = nowIso();
        const votes = Object.values(huddle.votes);
        const yes = votes.filter((vote) => vote === "yes").length;
        const no = votes.filter((vote) => vote === "no").length;
        const accepted = yes > 0 && yes > no;

        let next: PulseState = {
          ...current,
          huddles: current.huddles.map((item) =>
            item.id === huddleId
              ? { ...item, status: "closed", closedAt }
              : item,
          ),
        };

        const threadResult = ensureThread(
          next,
          huddle.anchor,
          current.currentUserId,
          huddle.title,
          "decision",
        );
        next = threadResult.state;
        const thread = threadResult.thread;

        const systemText = accepted
          ? `Круг «${huddle.title}» закрыт: за ${yes}, против ${no}. Решение зафиксировано и резонирует на связанные сущности.`
          : `Круг «${huddle.title}» закрыт без решения: за ${yes}, против ${no}.`;

        if (accepted) {
          const decisionId = newId("d");
          const createdAt = nowIso();
          const message: PulseMessage = {
            id: newId("m"),
            threadId: thread.id,
            authorId: current.currentUserId,
            kind: "decision",
            body: `Решение по кругу: ${huddle.title}${huddle.agenda ? ` — ${huddle.agenda}` : ""}.`,
            createdAt,
            decisionId,
            reactions: {},
          };
          next = {
            ...next,
            messages: [...next.messages, message],
            decisions: [
              {
                id: decisionId,
                threadId: thread.id,
                messageId: message.id,
                anchor: huddle.anchor,
                title: truncateText(huddle.title, 190),
                status: "active",
                resolvedBy: current.currentUserId,
                resolvedAt: createdAt,
              },
              ...next.decisions.map((decision) =>
                decision.anchor.key === huddle.anchor.key &&
                decision.status === "active"
                  ? { ...decision, status: "superseded" as const }
                  : decision,
              ),
            ],
            huddles: next.huddles.map((item) =>
              item.id === huddleId
                ? { ...item, outcomeDecisionId: decisionId }
                : item,
            ),
          };
        }

        const appended = appendMessage(next, thread.id, {
          authorId: null,
          kind: "system",
          body: systemText,
        });
        next = appended.state;

        return {
          ...next,
          threads: next.threads.map((item) =>
            item.id === thread.id
              ? { ...item, lastMessageAt: closedAt, status: accepted ? "resolved" : item.status }
              : item,
          ),
        };
      });
    },
    [currentMember],
  );

  const cancelHuddle = useCallback(
    (huddleId: string) => {
      if (!can(currentMember, "call_huddle")) return;
      setState((current) => ({
        ...current,
        huddles: current.huddles.map((huddle) =>
          huddle.id === huddleId && huddle.status === "open"
            ? { ...huddle, status: "cancelled", closedAt: nowIso() }
            : huddle,
        ),
      }));
    },
    [currentMember],
  );

  const createHandoff = useCallback(
    (
      anchor: PulseEntity,
      toId: string,
      note: string,
      threadId?: string | null,
    ) => {
      if (!can(currentMember, "handoff")) return null;
      if (!toId || toId === currentMember.id) return null;
      const trimmedNote = note.trim();
      if (!trimmedNote) return null;
      const createdAt = nowIso();
      const handoffId = newId("hf");
      const target = state.members.find((member) => member.id === toId);

      setState((current) => {
        let next = current;
        let resolvedThreadId = threadId ?? null;
        if (!resolvedThreadId) {
          const existing = current.threads.find(
            (thread) => thread.anchor.key === anchor.key && thread.status === "open",
          );
          if (existing) {
            resolvedThreadId = existing.id;
          } else {
            const created = ensureThread(
              current,
              anchor,
              current.currentUserId,
              `Эстафета: ${anchor.label}`,
            );
            next = created.state;
            resolvedThreadId = created.thread.id;
          }
        }
        const handoff = {
          id: handoffId,
          threadId: resolvedThreadId,
          anchor,
          fromId: current.currentUserId,
          toId,
          note: trimmedNote,
          status: "pending" as const,
          createdAt,
        };
        const appended = appendMessage(next, resolvedThreadId, {
          authorId: null,
          kind: "handoff",
          body: `${currentMember.name} передал эстафету ${target?.name ?? "коллеге"}: ${trimmedNote}`,
          meta: { handoffId },
        });
        return {
          ...appended.state,
          handoffs: [handoff, ...current.handoffs],
        };
      });
      return handoffId;
    },
    [currentMember, state.members],
  );

  const setHandoffStatus = useCallback(
    (handoffId: string, status: PulseHandoffStatus) => {
      setState((current) => {
        const handoff = current.handoffs.find((item) => item.id === handoffId);
        if (!handoff) return current;
        const isSender = handoff.fromId === current.currentUserId;
        const isRecipient = handoff.toId === current.currentUserId;
        if (!isSender && !isRecipient) return current;
        if (status === "accepted" && !isRecipient) return current;
        let next: PulseState = {
          ...current,
          handoffs: current.handoffs.map((item) =>
            item.id === handoffId
              ? {
                  ...item,
                  status,
                  acceptedAt:
                    status === "accepted" ? nowIso() : item.acceptedAt,
                }
              : item,
          ),
        };
        if (handoff.threadId) {
          const actor = current.members.find(
            (member) => member.id === current.currentUserId,
          );
          const label =
            status === "accepted"
              ? "принял(а) эстафету"
              : status === "declined"
                ? "отклонил(а) эстафету"
                : "завершил(а) эстафету";
          next = appendMessage(next, handoff.threadId, {
            authorId: null,
            kind: "system",
            body: `${actor?.name ?? "Участник"} ${label} по «${handoff.anchor.label}».`,
          }).state;
        }
        return next;
      });
    },
    [],
  );

  const createInvite = useCallback(
    (
      email: string,
      name: string,
      role: PulseRole,
      permissions: PulsePermission[],
    ) => {
      const trimmedEmail = email.trim().toLowerCase();
      if (!trimmedEmail || !trimmedEmail.includes("@")) return null;
      if (!can(currentMember, "invite")) return null;
      const invite: PulseInvite = {
        id: newId("inv"),
        email: trimmedEmail,
        name: name.trim() || undefined,
        role,
        permissions,
        token: newId("pulse"),
        status: "pending",
        createdBy: currentMember.id,
        createdAt: nowIso(),
      };
      setState((current) => ({
        ...current,
        invites: [invite, ...current.invites],
      }));
      return invite;
    },
    [currentMember],
  );

  const acceptInvite = useCallback((inviteId: string) => {
    setState((current) => {
      const invite = current.invites.find((item) => item.id === inviteId);
      if (!invite || invite.status !== "pending") return current;
      const existing = current.members.find(
        (member) => member.username === invite.email.split("@")[0],
      );
      const displayName =
        invite.name ?? invite.email.split("@")[0] ?? "Участник";
      const memberId = existing?.id ?? newId("u");
      const nextMembers = existing
        ? current.members.map((member) =>
            member.id === existing.id
              ? {
                  ...member,
                  role: invite.role,
                  permissions: invite.permissions,
                }
              : member,
          )
        : [
            ...current.members,
            {
              id: memberId,
              name: displayName,
              initials: initialsFrom(displayName),
              color: colorFor(invite.email),
              username: invite.email.split("@")[0],
              title: invite.name ? "Приглашённый участник" : "Участник проекта",
              role: invite.role,
              permissions: invite.permissions,
              status: "online" as const,
              focusKey: null,
              lastSeenMin: 0,
            },
          ];
      return {
        ...current,
        members: nextMembers,
        invites: current.invites.map((item) =>
          item.id === inviteId ? { ...item, status: "accepted" } : item,
        ),
      };
    });
  }, []);

  const revokeInvite = useCallback(
    (inviteId: string) => {
      if (!can(currentMember, "invite") && !can(currentMember, "manage_roles")) {
        return;
      }
      setState((current) => ({
        ...current,
        invites: current.invites.map((invite) =>
          invite.id === inviteId && invite.status === "pending"
            ? { ...invite, status: "revoked" }
            : invite,
        ),
      }));
    },
    [currentMember],
  );

  const updateMember = useCallback(
    (memberId: string, role: PulseRole, permissions: PulsePermission[]) => {
      if (!can(currentMember, "manage_roles")) return;
      setState((current) => ({
        ...current,
        members: current.members.map((member) => {
          if (member.id !== memberId) return member;
          if (member.role === "owner" && role !== "owner") return member;
          return { ...member, role, permissions };
        }),
      }));
    },
    [currentMember],
  );

  const removeMember = useCallback(
    (memberId: string) => {
      if (!can(currentMember, "manage_roles")) return;
      setState((current) => {
        const target = current.members.find((member) => member.id === memberId);
        if (!target || target.role === "owner") return current;
        if (target.id === current.currentUserId) return current;
        return {
          ...current,
          members: current.members.filter((member) => member.id !== memberId),
        };
      });
    },
    [currentMember],
  );

  const resetPulse = useCallback(() => {
    setState(createInitialPulseState(context));
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, [context]);

  const value = useMemo<PulseStoreValue>(
    () => ({
      hydrated,
      state,
      context,
      currentMember,
      memberById,
      switchUser,
      setPresence,
      joinFocus,
      addThread,
      addMessage,
      toggleReaction,
      resolveDecision,
      setDecisionStatus,
      startHuddle,
      joinHuddle,
      voteHuddle,
      closeHuddle,
      cancelHuddle,
      createHandoff,
      setHandoffStatus,
      createInvite,
      acceptInvite,
      revokeInvite,
      updateMember,
      removeMember,
      resetPulse,
    }),
    [
      hydrated,
      state,
      context,
      currentMember,
      memberById,
      switchUser,
      setPresence,
      joinFocus,
      addThread,
      addMessage,
      toggleReaction,
      resolveDecision,
      setDecisionStatus,
      startHuddle,
      joinHuddle,
      voteHuddle,
      closeHuddle,
      cancelHuddle,
      createHandoff,
      setHandoffStatus,
      createInvite,
      acceptInvite,
      revokeInvite,
      updateMember,
      removeMember,
      resetPulse,
    ],
  );

  return (
    <PulseStoreContext.Provider value={value}>
      {children}
    </PulseStoreContext.Provider>
  );
}

export function usePulse() {
  const context = useContext(PulseStoreContext);
  if (!context) {
    throw new Error("usePulse must be used within PulseProvider");
  }
  return context;
}
