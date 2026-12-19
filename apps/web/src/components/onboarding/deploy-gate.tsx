"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function openDeployGate() {
  window.dispatchEvent(new Event("open-deploy-gate"));
}

export function DeployGate() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("open-deploy-gate", show);
    return () => window.removeEventListener("open-deploy-gate", show);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="nf-workspace-dialog sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="pr-7">Демо-режим: проект не задеплоен</DialogTitle>
          <DialogDescription>
            Сейчас всё работает на клиенте, как симуляция. Чтобы задачи, граф и AI-диспетчеры стали реальными и получили данные, нужен аккаунт и деплой проекта.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-2 rounded-xl bg-surface-2 p-3">
          {["Создать рабочее пространство", "Подключить репозиторий", "Включить AI-диспетчеров"].map((label) => (
            <li key={label} className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-foreground" />{label}
            </li>
          ))}
        </ul>
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <Button asChild><Link href="/register">Зарегистрироваться</Link></Button>
          <Button asChild variant="secondary"><Link href="/login">Войти</Link></Button>
          <DialogClose asChild><Button variant="ghost" className="sm:col-span-2">Остаться в демо</Button></DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
