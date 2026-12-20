-- ============================================================
-- Экспонирование доменных схем в PostgREST
-- ============================================================
-- В config.toml те же схемы перечислены для локального стека.
-- На managed-проекте список «Exposed schemas» живёт в настройке
-- авторизатора PostgREST, поэтому дублируем её миграцией.

alter role authenticator
  set pgrst.db_schemas = 'public,graphql_public,identity,workspace,graph,collab,ai,git,portfolio,audit,billing';

notify pgrst, 'reload config';
