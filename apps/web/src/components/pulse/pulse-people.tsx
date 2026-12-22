"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Crown,
  Eye,
  Link2,
  Lock,
  Settings2,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import {
  PULSE_PERMISSIONS,
  PULSE_ROLES,
  can,
  permissionMeta,
  presenceMeta,
  roleMeta,
  type PulseInvite,
  type PulsePermission,
  type PulseRole,
} from "@/lib/collab/model";
import { usePulse } from "@/lib/collab/store";
import { cn } from "@/lib/utils";
import { PulseAvatar, SectionTitle, StatusDot, ToneBadge } from "./pulse-shared";

function PermissionChips({ permissions }: { permissions: PulsePermission[] }) {
  if (!permissions.length) return null;
  return (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {permissions.map((permission) => (
        <span
          key={permission}
          title={permissionMeta[permission].hint}
          className="rounded border border-border bg-surface-2 px-1.5 py-0.5 text-[9px] text-muted-foreground"
        >
          {permissionMeta[permission].label}
        </span>
      ))}
    </div>
  );
}

function InviteCard({ invite }: { invite: PulseInvite }) {
  const { acceptInvite, revokeInvite, currentMember } = usePulse();
  const [copied, setCopied] = useState(false);
  const link = `/pulse?invite=${invite.token}`;
  const canManage = can(currentMember, "invite") || can(currentMember, "manage_roles");

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${link}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <li className="rounded-lg border border-border bg-surface-2/60 p-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-foreground">
            {invite.name ? `${invite.name} · ` : ""}
            <span className="font-normal text-muted-foreground">{invite.email}</span>
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <ToneBadge tone={roleMeta[invite.role].tone}>
              {roleMeta[invite.role].label}
            </ToneBadge>
            <Badge
              variant={
                invite.status === "accepted"
                  ? "emerald"
                  : invite.status === "revoked"
                    ? "rose"
                    : "amber"
              }
            >
              {invite.status === "accepted"
                ? "принято"
                : invite.status === "revoked"
                  ? "отозвано"
                  : "ожидает"}
            </Badge>
          </div>
          <PermissionChips permissions={invite.permissions} />
        </div>
        {invite.status === "pending" && canManage && (
          <Button
            size="icon-xs"
            variant="ghost"
            aria-label="Отозвать приглашение"
            onClick={() => revokeInvite(invite.id)}
          >
            <X />
          </Button>
        )}
      </div>

      {invite.status === "pending" && (
        <>
          <div className="mt-2 flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1">
            <Link2 className="size-3 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate font-mono text-[9px] text-muted-foreground">
              {link}
            </span>
            <button
              type="button"
              onClick={() => void copy()}
              className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-[9px] font-medium text-foreground hover:bg-surface-2"
            >
              {copied ? <Check className="size-3 text-accent-emerald" /> : <Copy className="size-3" />}
              {copied ? "скопировано" : "копировать"}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Button
              size="xs"
              variant="secondary"
              onClick={() => acceptInvite(invite.id)}
            >
              <Check className="size-3" />
              Принять (демо)
            </Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => revokeInvite(invite.id)}
            >
              <Trash2 className="size-3" />
              Отозвать
            </Button>
          </div>
        </>
      )}
    </li>
  );
}

export function PulsePeople() {
  const {
    state,
    context,
    currentMember,
    memberById,
    joinFocus,
    updateMember,
    removeMember,
    createInvite,
  } = usePulse();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<PulseRole>("builder");
  const [editPermissions, setEditPermissions] = useState<PulsePermission[]>([]);

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [inviteRole, setInviteRole] = useState<PulseRole>("builder");
  const [invitePermissions, setInvitePermissions] = useState<PulsePermission[]>(
    roleMeta.builder.permissions,
  );
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [lastInviteLink, setLastInviteLink] = useState<string | null>(null);

  const canInvite = can(currentMember, "invite");
  const canManage = can(currentMember, "manage_roles");
  const manager = canInvite || canManage;

  const invites = useMemo(
    () => [...state.invites].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.invites],
  );

  function startEdit(memberId: string) {
    const member = memberById(memberId);
    if (!member) return;
    setEditingId(memberId);
    setEditRole(member.role);
    setEditPermissions([...member.permissions]);
  }

  function changeEditRole(role: PulseRole) {
    setEditRole(role);
    setEditPermissions(
      role === "owner" || role === "admin"
        ? [...PULSE_PERMISSIONS]
        : [...roleMeta[role].permissions],
    );
  }

  function toggleEditPermission(permission: PulsePermission) {
    setEditPermissions((current) =>
      current.includes(permission)
        ? current.filter((item) => item !== permission)
        : [...current, permission],
    );
  }

  function submitEdit(memberId: string) {
    updateMember(memberId, editRole, editPermissions);
    setEditingId(null);
  }

  function changeInviteRole(role: PulseRole) {
    setInviteRole(role);
    setInvitePermissions(
      role === "owner" || role === "admin"
        ? [...PULSE_PERMISSIONS]
        : [...roleMeta[role].permissions],
    );
  }

  function toggleInvitePermission(permission: PulsePermission) {
    setInvitePermissions((current) =>
      current.includes(permission)
        ? current.filter((item) => item !== permission)
        : [...current, permission],
    );
  }

  function submitInvite(event: React.FormEvent) {
    event.preventDefault();
    setInviteError(null);
    if (!email.trim() || !email.includes("@")) {
      setInviteError("Укажите корректный email.");
      return;
    }
    const invite = createInvite(email, name, inviteRole, invitePermissions);
    if (!invite) {
      setInviteError("Недостаточно прав или некорректные данные.");
      return;
    }
    setLastInviteLink(`/pulse?invite=${invite.token}`);
    setEmail("");
    setName("");
  }

  const onlineCount = state.members.filter((member) => member.status !== "away").length;

  return (
    <div className="space-y-4">
      <Panel className="p-4">
        <SectionTitle
          icon={<Crown className="size-3.5 text-accent-amber" />}
          title="Команда проекта"
          hint={`${state.members.length} участников · ${onlineCount} на связи`}
        />
        <ul className="mt-3 space-y-2">
          {state.members.map((member) => {
            const isCurrent = member.id === state.currentUserId;
            const editable = canManage && member.role !== "owner" && editingId !== member.id;
            return (
              <li
                key={member.id}
                className={cn(
                  "rounded-lg border p-2.5 transition-colors",
                  isCurrent
                    ? "border-accent-cyan/30 bg-accent-cyan/[0.04]"
                    : "border-border bg-surface-2/40",
                )}
              >
                <div className="flex items-start gap-2.5">
                  <PulseAvatar member={member} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-xs font-medium text-foreground">
                        {member.name}
                      </span>
                      {isCurrent && (
                        <span className="rounded border border-accent-cyan/25 bg-accent-cyan/10 px-1 py-0.5 text-[9px] text-accent-cyan">
                          это вы
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      {member.title} · {presenceMeta[member.status].label}
                      {member.lastSeenMin > 0 ? ` · ${member.lastSeenMin} мин назад` : ""}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      <ToneBadge tone={roleMeta[member.role].tone}>
                        {roleMeta[member.role].label}
                      </ToneBadge>
                      {member.role === "owner" ? (
                        <Badge variant="amber">
                          <Crown className="size-2.5" />
                          все права
                        </Badge>
                      ) : member.role === "observer" ? (
                        <Badge variant="slate">
                          <Eye className="size-2.5" />
                          только чтение
                        </Badge>
                      ) : null}
                    </div>
                    <PermissionChips permissions={member.permissions} />
                    {member.focusKey && (
                      <button
                        type="button"
                        disabled={isCurrent || !member.focusKey}
                        onClick={() => joinFocus(member.id)}
                        title={
                          isCurrent
                            ? "Ваш текущий фокус"
                            : "Присоединиться к фокусу коллеги"
                        }
                        className={cn(
                          "mt-1.5 flex w-full items-center gap-1.5 rounded-md border border-border bg-card px-1.5 py-1 text-left text-[9px]",
                          isCurrent
                            ? "text-muted-foreground"
                            : "text-foreground/80 hover:border-accent-cyan/30 hover:text-accent-cyan",
                        )}
                      >
                        <StatusDot status="focus" className="size-1.5 animate-none" />
                        <span className="min-w-0 flex-1 truncate">
                          Фокус: {context.byKey[member.focusKey]?.label ?? member.focusKey}
                        </span>
                        {!isCurrent && <span className="shrink-0">присоединиться →</span>}
                      </button>
                    )}
                  </div>
                  {editable && (
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      aria-label={`Настроить права ${member.name}`}
                      onClick={() => startEdit(member.id)}
                    >
                      <Settings2 className="size-3" />
                    </Button>
                  )}
                </div>

                {editingId === member.id && canManage && (
                  <div className="mt-2.5 space-y-2 rounded-lg border border-border bg-card p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-medium text-foreground">
                        Роль и специальные права
                      </span>
                      <Button
                        size="icon-xs"
                        variant="ghost"
                        aria-label="Закрыть настройку"
                        onClick={() => setEditingId(null)}
                      >
                        <X />
                      </Button>
                    </div>
                    <select
                      value={editRole}
                      onChange={(event) =>
                        changeEditRole(event.target.value as PulseRole)
                      }
                      aria-label="Роль участника"
                      className="h-7 w-full rounded-lg border border-input bg-transparent px-2 text-xs"
                    >
                      {PULSE_ROLES.filter((role) => role !== "owner").map((role) => (
                        <option key={role} value={role}>
                          {roleMeta[role].label}
                        </option>
                      ))}
                    </select>
                    <div className="space-y-1">
                      {PULSE_PERMISSIONS.map((permission) => (
                        <label
                          key={permission}
                          className="flex items-start gap-2 text-[10px] text-muted-foreground"
                        >
                          <input
                            type="checkbox"
                            checked={editPermissions.includes(permission)}
                            disabled={editRole === "admin" || editRole === "owner"}
                            onChange={() => toggleEditPermission(permission)}
                            className="mt-0.5 accent-[var(--accent-ink)]"
                          />
                          <span>
                            <span className="text-foreground">
                              {permissionMeta[permission].label}
                            </span>{" "}
                            — {permissionMeta[permission].hint}
                          </span>
                        </label>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button size="xs" onClick={() => submitEdit(member.id)}>
                        <Check className="size-3" />
                        Сохранить
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => removeMember(member.id)}
                      >
                        <Trash2 className="size-3" />
                        Убрать
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel className="p-4">
        <SectionTitle
          icon={<UserPlus className="size-3.5 text-accent-cyan" />}
          title="Приглашения"
          hint="Ссылка с ролью и правами — принять может приглашённый"
        />

        {manager ? (
          <>
            {canInvite && (
              <form onSubmit={submitInvite} className="mt-3 space-y-2">
                <Input
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="email@команды.dev"
                  aria-label="Email приглашённого"
                  type="email"
                />
                <Input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Имя (необязательно)"
                  aria-label="Имя приглашённого"
                />
                <select
                  value={inviteRole}
                  onChange={(event) =>
                    changeInviteRole(event.target.value as PulseRole)
                  }
                  aria-label="Роль приглашённого"
                  className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-xs"
                >
                  {PULSE_ROLES.filter((role) => role !== "owner").map((role) => (
                    <option key={role} value={role}>
                      {roleMeta[role].label} — {roleMeta[role].hint}
                    </option>
                  ))}
                </select>
                <div className="rounded-lg border border-border bg-surface-2/50 p-2">
                  <p className="mb-1.5 text-[10px] font-medium text-muted-foreground">
                    Специальные права
                  </p>
                  <div className="space-y-1">
                    {PULSE_PERMISSIONS.map((permission) => (
                      <label
                        key={permission}
                        className="flex items-start gap-2 text-[10px] text-muted-foreground"
                      >
                        <input
                          type="checkbox"
                          checked={invitePermissions.includes(permission)}
                          disabled={inviteRole === "admin"}
                          onChange={() => toggleInvitePermission(permission)}
                          className="mt-0.5 accent-[var(--accent-ink)]"
                        />
                        <span>
                          <span className="text-foreground">
                            {permissionMeta[permission].label}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
                {inviteError && (
                  <p role="alert" className="text-[10px] text-accent-rose">
                    {inviteError}
                  </p>
                )}
                <Button type="submit" size="sm" className="w-full">
                  <UserPlus className="size-3.5" />
                  Создать приглашение
                </Button>
                {lastInviteLink && (
                  <p className="rounded-md border border-accent-emerald/25 bg-accent-emerald/10 px-2 py-1.5 font-mono text-[9px] text-accent-emerald wrap-anywhere">
                    Ссылка готова: {lastInviteLink}
                  </p>
                )}
              </form>
            )}
            {!canInvite && (
              <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-border bg-surface-2/60 p-2 text-[10px] text-muted-foreground">
                <Lock className="mt-0.5 size-3 shrink-0" />
                Приглашать новых участников может только тот, у кого есть право
                «Приглашать».
              </p>
            )}

            {invites.length > 0 && (
              <ul className="mt-3 space-y-2">
                {invites.map((invite) => (
                  <InviteCard key={invite.id} invite={invite} />
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="mt-2 flex items-start gap-1.5 rounded-lg border border-border bg-surface-2/60 p-2 text-[10px] text-muted-foreground">
            <Lock className="mt-0.5 size-3 shrink-0" />
            Приглашения и роли доступны владельцу и администраторам проекта.
          </p>
        )}
      </Panel>
    </div>
  );
}
