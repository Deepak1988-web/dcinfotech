-- Run this once if your database was created before previous/current/actual report points were added.
-- This fixes 400 save errors caused by missing report detail columns.

alter table public.report_details
  add column if not exists previous_points numeric not null default 0,
  add column if not exists current_total_points numeric not null default 0,
  add column if not exists actual_points numeric not null default 0;

-- Backfill old report rows so they still display correctly.
update public.report_details
set actual_points = points,
    current_total_points = points
where actual_points = 0
  and current_total_points = 0
  and points <> 0;
