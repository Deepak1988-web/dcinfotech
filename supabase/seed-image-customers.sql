-- Unique customers extracted from the shared images.
-- No referrals are assigned here. You can add referrals later from the app.

insert into public.customers (customer_id, mobile_number, referred_by_customer_id)
values
  ('leela8844', '7799866999', null),
  ('ravirenu6660', '7799276666', null),
  ('srinu8844', '6309580457', null),
  ('Nageswara6666', '9908764647', null),
  ('Rambabu4448', '9100055336', null),
  ('Shivam8844', '9701411553', null),
  ('Suresh6660', '9494706004', null),
  ('Jagadeesh8844', '9398344409', null),
  ('Murali6660', '7981597042', null),
  ('NNNaidu6666', '8919704155', null),
  ('Kiran6660', '7671028252', null),
  ('Prasanth0000', '6304727774', null),
  ('Shankar6666', '7396976599', null),
  ('veerswamy6666', '9347348790', null),
  ('Prabhu6660', '7731912667', null),
  ('Nandhu6666', '8309144481', null),
  ('Bala6666', '9989304559', null),
  ('Ganapathi6666', '9966575551', null),
  ('Sai6060', '6305018740', null),
  ('Saibabu1313', '7799408854', null),
  ('Delip8844', '9391953565', null),
  ('KVB6666', '9182872422', null),
  ('Bannu4444', '9676318072', null),
  ('Ramesh2200', '8919104051', null),
  ('Praveen6666', '9948663099', null)
on conflict (customer_id) do update
set mobile_number = excluded.mobile_number,
    referred_by_customer_id = null;
