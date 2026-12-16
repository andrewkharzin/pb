-- Расширения размещаем в отдельной схеме extensions (конвенция Supabase).
create schema if not exists extensions;

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists vector with schema extensions;
