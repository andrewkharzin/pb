import { AuditClient } from "@/components/audit/audit-client";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Проверка проекта" };

export default function AuditPage() {
  return <>
    <PageHeader eyebrow="Проверка проекта" title="Что работает, что нет и почему"
      description="Сверьте состояние задач с находками, проверьте зависимости и отправьте исправления на доску." />
    <AuditClient />
  </>;
}
