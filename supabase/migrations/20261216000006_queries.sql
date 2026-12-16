-- ============================================================
-- Базовые запросы графа и векторного поиска (RAG-ready)
-- ============================================================

-- Все блокеры задачи (рекурсивно по рёбрам blocks).
-- security invoker: RLS на edges/nodes применяется автоматически.
create or replace function public.get_node_blockers(p_node_id uuid)
returns setof public.nodes
language sql
stable
set search_path = public
as $$
  with recursive blockers(id) as (
    select e.source_id
    from public.edges e
    where e.target_id = p_node_id
      and e.relation = 'blocks'

    union

    select e.source_id
    from public.edges e
    join blockers b on e.target_id = b.id
    where e.relation = 'blocks'
  )
  select n.*
  from public.nodes n
  join blockers b on b.id = n.id
  where n.deleted_at is null;
$$;

-- Соседи узла в графе до заданной глубины (1..5)
create or replace function public.get_node_subgraph(
  p_node_id uuid,
  p_depth int default 2
)
returns table (
  id uuid,
  node_type text,
  title text,
  status text,
  depth int
)
language sql
stable
set search_path = public
as $$
  with recursive neighbors(id, depth) as (
    select p_node_id, 0

    union

    select
      case
        when e.source_id = n.id then e.target_id
        else e.source_id
      end,
      n.depth + 1
    from neighbors n
    join public.edges e
      on e.source_id = n.id or e.target_id = n.id
    where n.depth < greatest(0, least(coalesce(p_depth, 2), 5))
  )
  select
    nd.id,
    no.type as node_type,
    no.title,
    no.status,
    min(nd.depth)::int as depth
  from neighbors nd
  join public.nodes no on no.id = nd.id
  where no.deleted_at is null
  group by nd.id, no.type, no.title, no.status
  order by min(nd.depth), no.title;
$$;

-- Векторный поиск по узлам проекта (pgvector HNSW, cosine distance)
create or replace function public.match_nodes(
  p_query_embedding extensions.halfvec(1536),
  p_project_id uuid,
  p_match_count int default 10
)
returns table (
  id uuid,
  title text,
  similarity double precision
)
language sql
stable
set search_path = public, extensions
as $$
  select
    n.id,
    n.title,
    (1 - (n.embedding <=> p_query_embedding))::double precision as similarity
  from public.nodes n
  where n.project_id = p_project_id
    and n.deleted_at is null
    and n.embedding is not null
  order by n.embedding <=> p_query_embedding
  limit greatest(1, least(coalesce(p_match_count, 10), 100));
$$;

revoke execute on function public.get_node_blockers(uuid) from public;
revoke execute on function public.get_node_subgraph(uuid, int) from public;
revoke execute on function public.match_nodes(extensions.halfvec, uuid, int) from public;

grant execute on function public.get_node_blockers(uuid) to authenticated, service_role;
grant execute on function public.get_node_subgraph(uuid, int) to authenticated, service_role;
grant execute on function public.match_nodes(extensions.halfvec, uuid, int) to authenticated, service_role;
