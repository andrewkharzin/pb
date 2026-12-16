"use client";

import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  GitBranch,
  GitCommitHorizontal,
  Link2,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Webhook,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  demoDeliveries,
  demoIntegrations,
  getNodeByKey,
  statusLabels,
  type DemoIntegration,
} from "@/lib/demo/data";
import { cn } from "@/lib/utils";

type ConnectionStatus = DemoIntegration["status"];

const accentClasses = {
  cyan: {
    icon: "border-cyan-400/20 bg-cyan-400/10 text-cyan-300",
    glow: "bg-cyan-400/10",
  },
  violet: {
    icon: "border-violet-400/20 bg-violet-400/10 text-violet-300",
    glow: "bg-violet-500/10",
  },
  amber: {
    icon: "border-amber-400/20 bg-amber-400/10 text-amber-300",
    glow: "bg-amber-400/10",
  },
};

const deliveryStatusStyles = {
  processed: "border-emerald-400/20 bg-emerald-400/10 text-emerald-200",
  ignored: "border-slate-400/20 bg-slate-400/10 text-slate-300",
  failed: "border-rose-400/20 bg-rose-400/10 text-rose-200",
};

const initialLastSync: Record<string, string> = {
  gitea: "2 минуты назад",
  github: "вчера, 18:40",
  gitlab: "—",
};

export function IntegrationsClient() {
  const [connections, setConnections] = useState<Record<string, ConnectionStatus>>(
    () =>
      Object.fromEntries(
        demoIntegrations.map((integration) => [
          integration.id,
          integration.status,
        ]),
      ),
  );
  const [lastSync, setLastSync] = useState<Record<string, string>>(initialLastSync);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [webhookText, setWebhookText] = useState(
    "feat(dispatcher): guard blockers BRAIN-27",
  );
  const [linkedKeys, setLinkedKeys] = useState<string[]>(["BRAIN-35"]);
  const [toast, setToast] = useState<{
    tone: "success" | "info" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!copiedId) return;
    const timeout = window.setTimeout(() => setCopiedId(null), 1600);
    return () => window.clearTimeout(timeout);
  }, [copiedId]);

  const detectedKeys = useMemo(() => {
    const matches = webhookText.matchAll(/\b([A-Z][A-Z0-9]{1,9})-(\d+)\b/g);
    return Array.from(
      new Set(Array.from(matches).map((match) => `${match[1]}-${match[2]}`)),
    );
  }, [webhookText]);

  const detectedNodes = detectedKeys.map((key) => ({
    key,
    node: getNodeByKey(key),
  }));
  const linkableKeys = detectedNodes
    .filter((item) => item.node)
    .map((item) => item.key);

  async function syncIntegration(integration: DemoIntegration) {
    if (syncingId) return;

    setSyncingId(integration.id);
    await new Promise((resolve) => window.setTimeout(resolve, 850));
    setLastSync((current) => ({
      ...current,
      [integration.id]: "только что",
    }));
    setSyncingId(null);
    setToast({
      tone: "success",
      message: `${integration.provider}: вебхуки синхронизированы, git_links актуальны.`,
    });
  }

  function toggleConnection(integration: DemoIntegration) {
    const current = connections[integration.id];

    if (current === "not_connected") {
      setConnections((state) => ({
        ...state,
        [integration.id]: "connected",
      }));
      setLastSync((state) => ({
        ...state,
        [integration.id]: "только что",
      }));
      setToast({
        tone: "success",
        message: `${integration.provider} подключён в demo-режиме. Токен лежит в Vault, не в БД.`,
      });
      return;
    }

    if (current === "connected") {
      setConnections((state) => ({ ...state, [integration.id]: "paused" }));
      setToast({
        tone: "info",
        message: `${integration.provider}: синхронизация приостановлена.`,
      });
      return;
    }

    setConnections((state) => ({ ...state, [integration.id]: "connected" }));
    setToast({
      tone: "success",
      message: `${integration.provider}: синхронизация возобновлена.`,
    });
  }

  async function copyWebhook(integration: DemoIntegration) {
    try {
      await navigator.clipboard.writeText(
        `https://projectbrain.supabase.co/functions/v1/git-webhook/${integration.id}`,
      );
      setCopiedId(integration.id);
    } catch {
      setCopiedId(null);
    }
  }

  function attachLinks() {
    if (linkableKeys.length === 0) {
      setToast({
        tone: "error",
        message:
          "В сообщении нет ключа существующей задачи — доставка получит ignored.",
      });
      return;
    }

    const fresh = linkableKeys.filter((key) => !linkedKeys.includes(key));

    if (fresh.length === 0) {
      setToast({
        tone: "info",
        message: `Повторная доставка проигнорирована: ${linkableKeys.join(", ")} уже привязана (unique delivery_id).`,
      });
      return;
    }

    setLinkedKeys((current) => [...fresh, ...current]);
    setToast({
      tone: "success",
      message: `Созданы git_links: ${fresh.join(", ")} → commit.`,
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        {demoIntegrations.map((integration) => {
          const status = connections[integration.id];
          const accent = accentClasses[integration.accent];
          const syncing = syncingId === integration.id;
          const isConnected = status === "connected";
          const isPaused = status === "paused";

          return (
            <section
              key={integration.id}
              className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5"
            >
              <div
                className={cn(
                  "pointer-events-none absolute -right-12 -top-12 size-36 rounded-full blur-3xl",
                  accent.glow,
                )}
              />
              <div className="relative flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "flex size-10 items-center justify-center rounded-xl border",
                      accent.icon,
                    )}
                  >
                    <GitBranch className="size-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-medium text-white">
                      {integration.provider}
                    </h2>
                    <p className="font-mono text-[10px] text-slate-500">
                      {isConnected || isPaused
                        ? integration.repo
                        : "Не подключён"}
                    </p>
                  </div>
                </div>
                <Badge
                  variant={
                    isConnected ? "emerald" : isPaused ? "amber" : "slate"
                  }
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      isConnected
                        ? "bg-emerald-300"
                        : isPaused
                          ? "bg-amber-300"
                          : "bg-slate-500",
                    )}
                  />
                  {isConnected
                    ? "connected"
                    : isPaused
                      ? "paused"
                      : "not connected"}
                </Badge>
              </div>

              <div className="relative mt-4 grid grid-cols-2 gap-2 text-[10px]">
                <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2">
                  <p className="text-slate-600">Ветка</p>
                  <p className="mt-0.5 font-mono text-slate-300">
                    {isConnected || isPaused ? integration.branch : "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2">
                  <p className="text-slate-600">Вебхуки</p>
                  <p className="mt-0.5 font-mono text-slate-300">
                    {isConnected || isPaused ? integration.webhooks : 0}
                  </p>
                </div>
                <div className="col-span-2 rounded-lg border border-white/[0.06] bg-white/[0.015] px-2.5 py-2">
                  <p className="flex items-center gap-1.5 text-slate-600">
                    <Clock className="size-2.5" />
                    Последняя синхронизация
                  </p>
                  <p className="mt-0.5 text-slate-300">
                    {lastSync[integration.id] ?? "—"}
                  </p>
                </div>
              </div>

              <div className="relative mt-4 flex flex-wrap gap-2">
                {status !== "not_connected" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => syncIntegration(integration)}
                      disabled={syncing}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] text-[10px] text-slate-300 transition hover:border-cyan-400/30 hover:text-white disabled:opacity-60"
                    >
                      {syncing ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <RefreshCw className="size-3" />
                      )}
                      {syncing ? "Синхронизация…" : "Sync"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleConnection(integration)}
                      className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 text-[10px] text-slate-400 transition hover:border-white/20 hover:text-white"
                    >
                      {isConnected ? (
                        <>
                          <Pause className="size-3" />
                          Пауза
                        </>
                      ) : (
                        <>
                          <Play className="size-3" />
                          Возобновить
                        </>
                      )}
                    </button>
                    {integration.id === "gitea" && (
                      <button
                        type="button"
                        onClick={() => copyWebhook(integration)}
                        title="Скопировать URL webhook"
                        className="inline-flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 transition hover:border-cyan-400/30 hover:text-cyan-300"
                      >
                        {copiedId === integration.id ? (
                          <Check className="size-3 text-emerald-300" />
                        ) : (
                          <Copy className="size-3" />
                        )}
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleConnection(integration)}
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-300 to-blue-400 text-[10px] font-semibold text-slate-950 transition hover:brightness-110"
                  >
                    <Play className="size-3" />
                    Подключить {integration.provider}
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-medium text-white">
                <Link2 className="size-4 text-cyan-300" />
                Autolink playground
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
                Вставьте сообщение коммита или название ветки — ключ задачи
                найдётся автоматически.
              </p>
            </div>
            <Badge variant="cyan">BRAIN-123</Badge>
          </div>

          <input
            value={webhookText}
            onChange={(event) => setWebhookText(event.target.value)}
            placeholder="feat: ... BRAIN-27"
            className="mt-4 h-10 w-full rounded-xl border border-white/10 bg-[#060a11] px-3 font-mono text-[11px] text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-cyan-400/40"
          />

          <div className="mt-3 min-h-[96px] rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
            {detectedKeys.length === 0 ? (
              <p className="flex items-center gap-2 text-[11px] text-slate-500">
                <Webhook className="size-3.5 text-slate-600" />
                Ключ задачи не найден. Вебхук сохранит доставку со статусом{" "}
                <span className="font-mono text-slate-400">ignored</span>.
              </p>
            ) : (
              <div className="space-y-2">
                {detectedNodes.map(({ key, node }) => (
                  <div
                    key={key}
                    className={cn(
                      "flex items-center gap-3 rounded-lg border p-2.5",
                      node
                        ? "border-cyan-400/20 bg-cyan-400/[0.04]"
                        : "border-rose-400/20 bg-rose-400/[0.04]",
                    )}
                  >
                    <span className="font-mono text-[10px] text-cyan-200">
                      {key}
                    </span>
                    {node ? (
                      <>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11px] text-slate-200">
                            {node.title}
                          </p>
                          <p className="text-[9px] text-slate-500">
                            {statusLabels[node.status]}
                          </p>
                        </div>
                        {node.assignee && (
                          <Avatar person={node.assignee} size="sm" />
                        )}
                        {linkedKeys.includes(key) && (
                          <Badge variant="emerald">
                            <Check className="size-2.5" />
                            уже связано
                          </Badge>
                        )}
                      </>
                    ) : (
                      <p className="flex-1 text-[10px] text-rose-200/80">
                        Задача с таким ключом не найдена в проекте BRAIN
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[10px] text-slate-500">
              Найдено: {detectedKeys.length} · привязано в demo:{" "}
              <span className="font-mono text-slate-300">
                {linkedKeys.join(", ") || "—"}
              </span>
            </p>
            <button
              type="button"
              onClick={attachLinks}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-300 to-blue-400 px-4 text-[11px] font-semibold text-slate-950 transition hover:brightness-110"
            >
              <GitCommitHorizontal className="size-3.5" />
              Создать git_link
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-medium text-white">
                <Webhook className="size-4 text-violet-300" />
                Webhook deliveries
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
                Идемпотентность по{" "}
                <span className="font-mono">unique(provider, delivery_id)</span>
              </p>
            </div>
            <Badge variant="emerald">
              <ShieldCheck className="size-3" />
              идемпотентно
            </Badge>
          </div>

          <div className="mt-4 space-y-2">
            {demoDeliveries.map((delivery) => (
              <div
                key={delivery.id}
                className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.015] p-3"
              >
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03]">
                  <GitCommitHorizontal className="size-3 text-slate-400" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[11px] font-medium text-slate-200">
                      {delivery.provider}
                    </span>
                    <span className="font-mono text-[9px] text-slate-500">
                      {delivery.event}
                    </span>
                    {delivery.taskKey && (
                      <span className="font-mono text-[9px] text-cyan-300">
                        {delivery.taskKey}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate font-mono text-[10px] text-slate-500">
                    {delivery.detail}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[9px]",
                      deliveryStatusStyles[delivery.status],
                    )}
                  >
                    {delivery.status}
                  </span>
                  <span className="text-[9px] text-slate-600">
                    {delivery.time}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.03] p-4 text-[11px] leading-5 text-emerald-100/70">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-300" />
        <span>
          <span className="font-medium text-emerald-100">
            Секреты — только в Vault.
          </span>{" "}
          В таблице integrations хранятся лишь ссылки access_token_secret_id и
          webhook_secret_id. Сырые токены провайдеров в БД не попадают.
        </span>
      </div>

      {toast && (
        <div
          role="status"
          className={cn(
            "fixed bottom-5 right-5 z-[70] flex max-w-sm items-start gap-2.5 rounded-xl border px-4 py-3 text-xs shadow-2xl backdrop-blur-xl",
            toast.tone === "success" &&
              "border-emerald-400/25 bg-emerald-950/90 text-emerald-100",
            toast.tone === "error" &&
              "border-rose-400/25 bg-rose-950/90 text-rose-100",
            toast.tone === "info" &&
              "border-cyan-400/25 bg-cyan-950/90 text-cyan-100",
          )}
        >
          {toast.tone === "success" ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-300" />
          ) : (
            <Webhook className="mt-0.5 size-4 shrink-0 text-cyan-300" />
          )}
          <span className="leading-5">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 text-slate-500 hover:text-white"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
