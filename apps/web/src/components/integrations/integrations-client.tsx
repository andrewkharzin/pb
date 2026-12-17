"use client";

import { openDeployGate } from "@/components/onboarding/deploy-gate";
import { useOnboarding } from "@/lib/onboarding/store";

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
    icon: "border-accent-cyan/20 bg-accent-cyan/10 text-accent-cyan",
    glow: "bg-accent-cyan/10",
  },
  violet: {
    icon: "border-accent-violet/20 bg-accent-violet/10 text-accent-violet",
    glow: "bg-accent-violet/10",
  },
  amber: {
    icon: "border-accent-amber/20 bg-accent-amber/10 text-accent-amber",
    glow: "bg-accent-amber/10",
  },
};

const deliveryStatusStyles = {
  processed: "border-accent-emerald/20 bg-accent-emerald/10 text-accent-emerald",
  ignored: "border-border bg-muted/50 text-foreground/90",
  failed: "border-accent-rose/20 bg-accent-rose/10 text-accent-rose",
};

const initialLastSync: Record<string, string> = {
  gitea: "2 минуты назад",
  github: "вчера, 18:40",
  gitlab: "—",
};

export function IntegrationsClient() {
  const { plan } = useOnboarding();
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
    "feat(dispatcher): guard blockers NF-27",
  );
  const [linkedKeys, setLinkedKeys] = useState<string[]>(["NF-35"]);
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
    if (!plan) openDeployGate();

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
    if (!plan) openDeployGate();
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
        `https://nodifly.supabase.co/functions/v1/git-webhook/${integration.id}`,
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

    if (!plan) openDeployGate();
    setLinkedKeys((current) => [...fresh, ...current]);
    setToast({
      tone: "success",
      message: `Созданы git_links: ${fresh.join(", ")} → commit.`,
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {demoIntegrations.map((integration) => {
          const status = connections[integration.id];
          const accent = accentClasses[integration.accent];
          const syncing = syncingId === integration.id;
          const isConnected = status === "connected";
          const isPaused = status === "paused";

          return (
            <section
              key={integration.id}
              className="nf-work-card relative overflow-hidden rounded-2xl border border-border bg-card/50 p-5"
            >
              <div className="relative flex flex-wrap items-start justify-between gap-3">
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
                    <h2 className="text-sm font-medium text-foreground">
                      {integration.provider}
                    </h2>
                    <p className="font-mono text-[10px] text-muted-foreground">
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
                        ? "bg-accent-emerald"
                        : isPaused
                          ? "bg-accent-amber"
                          : "bg-muted-foreground",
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
                <div className="rounded-lg border border-border bg-muted/20 px-2.5 py-2">
                  <p className="text-muted-foreground/70">Ветка</p>
                  <p className="mt-0.5 font-mono text-foreground/90">
                    {isConnected || isPaused ? integration.branch : "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-muted/20 px-2.5 py-2">
                  <p className="text-muted-foreground/70">Вебхуки</p>
                  <p className="mt-0.5 font-mono text-foreground/90">
                    {isConnected || isPaused ? integration.webhooks : 0}
                  </p>
                </div>
                <div className="col-span-2 rounded-lg border border-border bg-muted/20 px-2.5 py-2">
                  <p className="flex items-center gap-1.5 text-muted-foreground/70">
                    <Clock className="size-2.5" />
                    Последняя синхронизация
                  </p>
                  <p className="mt-0.5 text-foreground/90">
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
                      className="inline-flex h-8 w-full sm:w-auto sm:flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-muted/30 text-[10px] text-foreground/90 transition hover:border-accent-cyan/30 hover:text-foreground disabled:opacity-60"
                    >
                      {syncing ? (
                        <Loader2 className="size-3 motion-safe:animate-spin" />
                      ) : (
                        <RefreshCw className="size-3" />
                      )}
                      {syncing ? "Синхронизация…" : "Sync"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleConnection(integration)}
                      className="inline-flex h-8 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-border bg-muted/30 px-3 text-[10px] text-muted-foreground transition hover:border-border hover:text-foreground"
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
                        className="inline-flex h-8 w-full sm:w-8 items-center justify-center rounded-lg border border-border bg-muted/30 text-muted-foreground transition hover:border-accent-cyan/30 hover:text-accent-cyan"
                      >
                        {copiedId === integration.id ? (
                          <Check className="size-3 text-accent-emerald" />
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
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-primary text-[10px] font-semibold text-primary-foreground transition hover:bg-primary/90"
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

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-border bg-card/50 p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Link2 className="size-4 text-accent-cyan" />
                Autolink playground
              </h2>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Вставьте сообщение коммита или название ветки — ключ задачи
                найдётся автоматически.
              </p>
            </div>
            <Badge variant="cyan">NF-123</Badge>
          </div>

          <input
            value={webhookText}
            onChange={(event) => setWebhookText(event.target.value)}
            placeholder="feat: ... NF-27"
            className="mt-4 h-10 w-full rounded-xl border border-border bg-muted/30 px-3 font-mono text-[11px] text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary/40"
          />

          <div className="mt-3 min-h-[96px] rounded-xl border border-border bg-muted/20 p-3">
            {detectedKeys.length === 0 ? (
              <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <Webhook className="size-3.5 text-muted-foreground/70" />
                Ключ задачи не найден. Вебхук сохранит доставку со статусом{" "}
                <span className="font-mono text-muted-foreground">ignored</span>.
              </p>
            ) : (
              <div className="space-y-2">
                {detectedNodes.map(({ key, node }) => (
                  <div
                    key={key}
                    className={cn(
                      "flex items-center gap-3 rounded-lg border p-2.5",
                      node
                        ? "border-accent-cyan/20 bg-accent-cyan/[0.04]"
                        : "border-accent-rose/20 bg-accent-rose/[0.04]",
                    )}
                  >
                    <span className="font-mono text-[10px] text-accent-cyan">
                      {key}
                    </span>
                    {node ? (
                      <>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11px] text-foreground">
                            {node.title}
                          </p>
                          <p className="text-[9px] text-muted-foreground">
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
                      <p className="flex-1 text-[10px] text-accent-rose/80">
                        Задача с таким ключом не найдена в проекте NF
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[10px] text-muted-foreground">
              Найдено: {detectedKeys.length} · привязано в demo:{" "}
              <span className="font-mono text-foreground/90">
                {linkedKeys.join(", ") || "—"}
              </span>
            </p>
            <button
              type="button"
              onClick={attachLinks}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-[11px] font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              <GitCommitHorizontal className="size-3.5" />
              Создать git_link
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card/50 p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Webhook className="size-4 text-accent-violet" />
                Webhook deliveries
              </h2>
              <p className="mt-1 text-[11px] text-muted-foreground">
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
                className="flex items-start gap-3 rounded-xl border border-border bg-muted/20 p-3"
              >
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/30">
                  <GitCommitHorizontal className="size-3 text-muted-foreground" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[11px] font-medium text-foreground">
                      {delivery.provider}
                    </span>
                    <span className="font-mono text-[9px] text-muted-foreground">
                      {delivery.event}
                    </span>
                    {delivery.taskKey && (
                      <span className="font-mono text-[9px] text-accent-cyan">
                        {delivery.taskKey}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate font-mono text-[10px] text-muted-foreground">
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
                  <span className="text-[9px] text-muted-foreground/70">
                    {delivery.time}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-accent-emerald/15 bg-accent-emerald/[0.03] p-4 text-[11px] leading-5 text-accent-emerald/70">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-accent-emerald" />
        <span>
          <span className="font-medium text-accent-emerald">
            Секреты — только в Vault.
          </span>{" "}
          В таблице integrations хранятся лишь ссылки access_token_secret_id и
          webhook_secret_id. Сырые токены провайдеров в БД не попадают.
        </span>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-5 right-5 sm:left-auto z-[70] flex max-w-sm items-start gap-2.5 rounded-xl border border-border bg-popover px-4 py-3 text-xs text-popover-foreground shadow-lg backdrop-blur-xl"
        >
          {toast.tone === "success" ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-accent-emerald" />
          ) : (
            <Webhook className="mt-0.5 size-4 shrink-0 text-accent-cyan" />
          )}
          <span className="leading-5">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
