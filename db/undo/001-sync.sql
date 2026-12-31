-- The way back. Todos stay on each device; only the synced copies go.
drop function public.todo_sync(jsonb);
drop schema todo cascade;
