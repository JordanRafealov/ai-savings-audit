alter table leads add column if not exists is_demo boolean not null default false;

delete from leads where email in ('qa-test+grokbuild@example.com', 'test@grokbuild.app');
