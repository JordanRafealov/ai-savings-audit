create table if not exists leads (
  id bigserial primary key,
  first_name text not null,
  email text not null,
  business_type text not null,
  team_size integer not null,
  admin_hours integer not null,
  hourly_cost integer not null,
  leads_per_month integer not null,
  hours_saved_per_week numeric(10, 2) not null,
  dollars_saved_per_year numeric(12, 2) not null,
  created_at timestamptz not null default now()
);

create index if not exists leads_created_at_idx on leads (created_at desc);
