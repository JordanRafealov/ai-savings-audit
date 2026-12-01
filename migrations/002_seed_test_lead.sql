insert into leads (
  first_name, email, business_type, team_size, admin_hours, hourly_cost,
  leads_per_month, hours_saved_per_week, dollars_saved_per_year
)
select 'Test from Grok Build', 'test@grokbuild.app', 'Agency', 8, 10, 45, 150, 49.25, 106380
where not exists (select 1 from leads where first_name = 'Test from Grok Build');
