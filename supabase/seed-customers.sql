-- Replace the sample rows below with your customer data, then run this in Supabase SQL editor.
-- customer_id must be unique.
-- referred_by_customer_id should contain the parent/referrer customer code, or null.

with customer_seed(customer_id, mobile_number, referred_by_customer_code) as (
  values
    ('CUST001', '9876543210', null),
    ('CUST002', '9876543211', 'CUST001'),
    ('CUST003', '9876543212', 'CUST001'),
    ('CUST004', '9876543213', 'CUST002')
),
inserted_or_updated as (
  insert into public.customers (customer_id, mobile_number)
  select customer_id, mobile_number
  from customer_seed
  on conflict (customer_id) do update
  set mobile_number = excluded.mobile_number
  returning id, customer_id
)
update public.customers child
set referred_by_customer_id = parent.id
from customer_seed seed
join public.customers parent
  on parent.customer_id = seed.referred_by_customer_code
where child.customer_id = seed.customer_id
  and seed.referred_by_customer_code is not null;

-- Clear referral for seed rows where referred_by_customer_code is null.
with customer_seed(customer_id, mobile_number, referred_by_customer_code) as (
  values
    ('CUST001', '9876543210', null),
    ('CUST002', '9876543211', 'CUST001'),
    ('CUST003', '9876543212', 'CUST001'),
    ('CUST004', '9876543213', 'CUST002')
)
update public.customers customer
set referred_by_customer_id = null
from customer_seed seed
where customer.customer_id = seed.customer_id
  and seed.referred_by_customer_code is null;
