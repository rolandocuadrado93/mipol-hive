-- MIPOL HIVE · what each person has, on the server. Run once, after 03-accounts.sql.

begin;

-- Guests who are inside right now start again: they do not have their own demo shop yet.
delete from "user" where "isAnonymous";

alter table profiles
  add column is_guest              boolean not null default false,
  add column delivery_method       text not null default 'pickup_point' check (delivery_method in ('pickup_point', 'home')),
  add column has_delivery_details  boolean not null default false;   -- false until they say where to deliver

-- Pinned alerts stay on Home until they are used or closed.
alter table alerts add column is_pinned boolean not null default true;

-- Each guest plays with their own boxes, so they never use up the real ones.
-- Empty: a real box. With a profile: a pretend box that only that guest can see.
alter table copies add column demo_profile_id bigint references profiles (id) on delete cascade;
create index on copies (demo_profile_id);

-- When a profile or a pretend box is deleted, its rentals go too.
alter table rentals
  drop constraint rentals_profile_id_fkey,
  drop constraint rentals_copy_id_fkey,
  add constraint rentals_profile_id_fkey foreign key (profile_id) references profiles (id) on delete cascade,
  add constraint rentals_copy_id_fkey foreign key (copy_id) references copies (id) on delete cascade;

-- If someone deletes their account with a game at home, the box goes back to the shelf.
create function free_copy() returns trigger language plpgsql as $$
begin
  if old.status not in ('closed', 'cancelled') then
    update copies set status = 'available' where id = old.copy_id;
  end if;
  return null;
end $$;

create trigger free_copy_when_rental_is_deleted after delete on rentals
  for each row execute function free_copy();

-- The public catalog only counts the real boxes.
create or replace view catalog as
select g.*,
       b.name as base_game_name,
       b.name_es as base_game_name_es,
       b.slug as base_game_slug,
       (select count(*) from copies c where c.game_id = g.id and c.status = 'available' and c.demo_profile_id is null) as available_copies,
       (select p.id from plans p where p.max_weight >= g.weight order by p.max_weight limit 1) as minimum_plan,
       case when g.weight <= 2 then 3.90 when g.weight <= 3 then 5.90 else 7.90 end as weekly_price
from games g
left join games b on b.id = g.base_game_id;

commit;

-- Last step, on its own: give yourself the store dashboard. Put the email of your account.
-- update profiles set role = 'store' where email = 'you@example.com';
