-- ============================================================
-- Поддомены: права сервисной роли и сброс устаревшего поддомена
--
-- Дополнение к 20261216000019_subdomains.sql:
--   * grant "all tables" из 20261216000016 не захватил identity.subdomains,
--     т.к. таблица создана позже — выдаём service_role полный доступ явно;
--   * если поддомен поменяли в обход триггера регистрации, реестр мог
--     рассинхронизироваться — на всякий случай чистим «осиротевшие» имена.
-- ============================================================

grant select, insert, update, delete on identity.subdomains to service_role;

-- Осиротевшие записи реестра (владельца больше нет) — в никуда не резолвятся
delete from identity.subdomains s
 where (s.kind = 'profile'
        and not exists (select 1 from identity.profiles p where p.id = s.profile_id))
    or (s.kind = 'organization'
        and not exists (select 1 from identity.organizations o where o.id = s.organization_id));
