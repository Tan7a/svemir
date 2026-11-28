-- 0014: search v2. One RPC behind the new search panel (/ or Cmd+K) and the
-- /search results page.
--
-- What it adds over search_block_cards (0011):
--   * Prefix matching while you type: "graph" also finds "graphite". The
--     stemmed websearch query (quotes, OR, -word still work) is OR-ed with a
--     prefix query built from the raw words ("graph:* & desi:*").
--   * Author names: papers match on paper_authors too.
--   * A sort argument: 'newest' (default), 'oldest' or 'relevance'. Relevance
--     uses ts_rank_cd with normalization 32 so long scraped articles that
--     repeat a word no longer drown out short, newer blocks.
--   * A snippet: the passage that matched, with each hit wrapped in the
--     private-use characters U+E000 / U+E001. The app turns those into <mark>
--     elements as plain text (no HTML is ever injected).
--
-- SECURITY INVOKER (the default) on purpose: the items RLS policy from 0012
-- keeps blocks that live only in private channels out of results for anon.
--
-- Additive and idempotent. Run this in the Supabase SQL editor. If the
-- function doesn't show up afterwards, run:  notify pgrst, 'reload schema';

begin;

create or replace function search_items(
  q text,
  lim int default 60,
  sort text default 'newest'
)
returns table (
  id uuid,
  url text,
  title text,
  description text,
  image_url text,
  source_name text,
  kind text,
  categories text[],
  created_at timestamptz,
  paper_authors text[],
  paper_year smallint,
  snippet text,
  rank real
)
language sql
stable
as $$
  with words as (
    -- Lowercase, keep letters/digits/spaces only (so to_tsquery can't choke).
    select trim(regexp_replace(lower(q), '[^[:alnum:][:space:]]+', ' ', 'g')) as w
  ),
  queries as (
    select
      websearch_to_tsquery('english', q) as web,
      case
        when w <> '' then
          to_tsquery('simple', regexp_replace(w, '[[:space:]]+', ':* & ', 'g') || ':*')
      end as pre
    from words
  ),
  tq as (
    select case when pre is null then web else web || pre end as tsq
    from queries
  ),
  hits as (
    select i.*, tq.tsq
    from items i, tq
    where i.search_tsv @@ tq.tsq
       or array_to_string(coalesce(i.paper_authors, '{}'), ' ') ilike '%' || q || '%'
    order by
      case when sort = 'relevance' then ts_rank_cd(i.search_tsv, tq.tsq, 32) end desc nulls last,
      case when sort = 'oldest' then i.created_at end asc,
      i.created_at desc
    limit lim
  )
  -- Headlines are computed only for the rows we return (ts_headline is the
  -- expensive part), over the description plus the first 4000 chars of the
  -- saved page text. Papers never have body_text (full text is private).
  select h.id,
         h.url::text,
         h.title::text,
         h.description::text,
         h.image_url::text,
         h.source_name::text,
         h.kind::text,
         h.categories::text[],
         h.created_at::timestamptz,
         h.paper_authors::text[],
         h.paper_year::smallint,
         ts_headline(
           'english',
           coalesce(h.description, '') || ' ' || left(coalesce(h.body_text, ''), 4000),
           h.tsq,
           'StartSel=' || chr(57344) || ', StopSel=' || chr(57345)
             || ', MaxWords=28, MinWords=12, ShortWord=2, MaxFragments=1'
         )::text as snippet,
         ts_rank_cd(h.search_tsv, h.tsq, 32)::real as rank
  from hits h
  order by
    case when sort = 'relevance' then ts_rank_cd(h.search_tsv, h.tsq, 32) end desc nulls last,
    case when sort = 'oldest' then h.created_at end asc,
    h.created_at desc;
$$;

grant execute on function search_items(text, int, text) to anon, authenticated;

commit;
