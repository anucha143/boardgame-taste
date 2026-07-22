-- Reserve the current product identity without rewriting applied migrations.
insert into public.reserved_usernames (username, reason)
values ('boardgametaste', 'product identity')
on conflict do nothing;
