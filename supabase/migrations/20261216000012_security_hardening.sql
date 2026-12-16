-- ============================================================
-- Security hardening по итогам Supabase advisors
-- ============================================================
-- 1. Триггерные функции объявлены SECURITY DEFINER, поэтому Postgres
--    по умолчанию выдаёт EXECUTE роли PUBLIC (а значит anon/authenticated),
--    и они становятся доступны через /rest/v1/rpc. Триггерам привилегия
--    EXECUTE не нужна: планировщик вызывает их вне проверки прав роли.
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.add_org_owner_member() from public, anon, authenticated;
revoke execute on function public.assign_node_number() from public, anon, authenticated;
revoke execute on function public.validate_node() from public, anon, authenticated;
revoke execute on function public.validate_edge() from public, anon, authenticated;
revoke execute on function public.sync_column_status_to_nodes() from public, anon, authenticated;
revoke execute on function public.validate_git_link() from public, anon, authenticated;
revoke execute on function public.assign_document_revision() from public, anon, authenticated;
revoke execute on function public.validate_artifact() from public, anon, authenticated;

-- 2. Индексы под внешние ключи (advisor: unindexed_foreign_keys)
create index if not exists organizations_owner_id_idx
  on public.organizations (owner_id);
create index if not exists projects_created_by_idx
  on public.projects (created_by);
create index if not exists nodes_created_by_idx
  on public.nodes (created_by);
create index if not exists integrations_created_by_idx
  on public.integrations (created_by);
create index if not exists ai_runs_started_by_idx
  on public.ai_runs (started_by);
create index if not exists prompt_templates_created_by_idx
  on public.prompt_templates (created_by);
create index if not exists document_revisions_author_id_idx
  on public.document_revisions (author_id);
create index if not exists artifacts_created_by_idx
  on public.artifacts (created_by);
create index if not exists comments_author_id_idx
  on public.comments (author_id);
create index if not exists portfolio_pages_ai_run_id_idx
  on public.portfolio_pages (ai_run_id);
