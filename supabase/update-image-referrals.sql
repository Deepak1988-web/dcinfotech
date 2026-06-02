-- Referral mapping extracted from the shared images.
-- Run this after supabase/seed-image-customers.sql.

with referral_seed(child_customer_id, parent_customer_id) as (
  values
    -- Leela8844 image
    ('ravirenu6660', 'leela8844'),
    ('srinu8844', 'leela8844'),
    ('Nageswara6666', 'leela8844'),
    ('Rambabu4448', 'leela8844'),

    -- Shivam8844 image
    ('Suresh6660', 'Shivam8844'),
    ('Jagadeesh8844', 'Shivam8844'),
    ('Murali6660', 'Shivam8844'),
    ('NNNaidu6666', 'Shivam8844'),
    ('Kiran6660', 'Shivam8844'),
    ('Prasanth0000', 'Shivam8844'),
    ('Shankar6666', 'Shivam8844'),
    ('veerswamy6666', 'Shivam8844'),
    ('Prabhu6660', 'Shivam8844'),
    ('Nandhu6666', 'Shivam8844'),
    ('Bala6666', 'Shivam8844'),
    ('Ganapathi6666', 'Shivam8844'),
    ('Sai6060', 'Shivam8844'),

    -- Saibabu1313 image
    ('Delip8844', 'Saibabu1313'),
    ('KVB6666', 'Saibabu1313'),
    ('Bannu4444', 'Saibabu1313'),
    ('Ramesh2200', 'Saibabu1313'),
    ('Praveen6666', 'Saibabu1313')
)
update public.customers child
set referred_by_customer_id = parent.id
from referral_seed seed
join public.customers parent
  on parent.customer_id = seed.parent_customer_id
where child.customer_id = seed.child_customer_id;

-- Keep the image header customers as top-level customers.
update public.customers
set referred_by_customer_id = null
where customer_id in ('leela8844', 'Shivam8844', 'Saibabu1313');
