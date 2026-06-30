-- Ensure created_at has a default and backfill NULLs
alter table stock_transactions
    alter column created_at set default now();

update stock_transactions
set created_at = now()
where created_at is null;

-- Make column not nullable (keeps default)
alter table stock_transactions
    alter column created_at set not null;
