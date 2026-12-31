-- Todo sync. Everything lives in its own "todo" area, which the web cannot reach directly.
-- The only way in is one function, and only for people listed in todo.people.

create schema todo;
revoke all on schema todo from public;

-- Who may use it. Filled by hand, never from this repository.
create table todo.people (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table todo.items (
  user_id uuid not null references todo.people (user_id) on delete cascade,
  id uuid not null,
  text text not null check (length(text) <= 2000),
  done boolean not null,
  due date,
  made bigint not null,      -- when it was added, for the order of the list
  changed bigint not null,   -- when it last changed, so the latest change wins
  deleted boolean not null,  -- a deleted item stays as an empty mark, so other devices hear about it
  primary key (user_id, id),
  check (not deleted or text = '')
);

alter table todo.people enable row level security;
alter table todo.items enable row level security;

-- Takes a device's items, keeps the latest version of each, and gives back the whole list.
create function public.todo_sync(p_items jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  latest bigint := floor(extract(epoch from now()) * 1000) + 60000;  -- a clock may be a minute fast, no more
begin
  if me is null or not exists (select 1 from todo.people p where p.user_id = me) then
    raise exception 'refused' using errcode = '42501';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 5000 or octet_length(p_items::text) > 1000000 then
    raise exception 'too much or not a list' using errcode = '22023';
  end if;

  insert into todo.items as old (user_id, id, text, done, due, made, changed, deleted)
  select me, i.id, i.text, i.done, i.due, i.made, least(i.changed, latest), i.deleted
  from jsonb_to_recordset(p_items) as i (id uuid, text text, done boolean, due date, made bigint, changed bigint, deleted boolean)
  on conflict (user_id, id) do update
    set text = excluded.text, done = excluded.done, due = excluded.due, changed = excluded.changed, deleted = excluded.deleted
    where excluded.changed > old.changed;

  return (
    select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'id', t.id, 'text', t.text, 'done', t.done, 'due', t.due, 'made', t.made, 'changed', t.changed, 'deleted', t.deleted)) order by t.made, t.id), '[]')
    from todo.items t where t.user_id = me
  );
end $$;

revoke all on function public.todo_sync(jsonb) from public, anon;
grant execute on function public.todo_sync(jsonb) to authenticated;
