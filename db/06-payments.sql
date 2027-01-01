-- MIPOL HIVE · test payments with Stripe. Run once, after 05-deposits.sql.
-- Card numbers are never here: Stripe keeps them. We only save Stripe's own references.

begin;

alter table profiles add column stripe_customer_id text unique;             -- "cus_..."
alter table subscriptions add column stripe_subscription_id text unique;    -- "sub_...", empty for guests
alter table rentals
  add column stripe_payment_id text,                                        -- "pi_...", to give the deposit back
  add column deposit_refund    numeric(6,2) check (deposit_refund between 0 and deposit);  -- empty until the store decides

-- Each payment page that has already been dealt with. Stripe may tell us about the same one
-- twice, and the primary key makes sure that nobody gets two rentals for one payment.
create table payments (
  session_id  text primary key,                                             -- "cs_..."
  profile_id  bigint references profiles (id) on delete set null,
  outcome     text not null check (outcome in ('done', 'refunded')),
  created_at  timestamptz not null default now()
);
create index on payments (profile_id);

-- A new kind of alert.
alter table alerts
  drop constraint alerts_type_check,
  add constraint alerts_type_check
    check (type in ('copy_available', 'slot_free', 'deposit_released', 'deposit_kept', 'new_arrival', 'at_pickup_point'));

commit;
