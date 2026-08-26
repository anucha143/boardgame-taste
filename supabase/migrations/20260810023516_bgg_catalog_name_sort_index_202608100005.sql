-- Keep the prefix-search operator-class index for title lookup, and add a
-- normal B-tree ordering index for the unfiltered name browse path. Including
-- the lightweight projection lets PostgreSQL satisfy the first page without
-- sorting or visiting every catalog heap row.

create index if not exists bgg_catalog_items_name_sort_idx
  on public.bgg_catalog_items (snapshot_id, normalized_name, bgg_id)
  include (primary_name, game_rank, average_rating, source_fetched_at);
;
