-- MIPOL HIVE · database schema (PostgreSQL)
-- Run once, on an empty database. Then run 02-sample-data.sql.
-- Text shown on screen is stored in English, with its Spanish version in the column ending in _es.

begin;

create table plans (
  id          text primary key,
  name        text not null unique,
  name_es     text not null unique,
  max_games   smallint not null check (max_games > 0),
  max_weight  numeric(3,2) not null check (max_weight between 1 and 5),
  price       numeric(6,2) not null check (price >= 0)
);

create table pickup_points (
  id                integer generated always as identity primary key,
  name              text not null unique,
  name_es           text not null unique,
  opening_hours     text not null,
  opening_hours_es  text not null
);

-- Each person's profile. The password is not here: the login system stores it,
-- and auth_id links the two.
create table profiles (
  id               bigint generated always as identity primary key,
  auth_id          text unique,
  name             text not null,
  email            text not null unique,
  role             text not null default 'customer' check (role in ('customer', 'store')),
  address          text,
  postal_code      text,
  city             text,
  pickup_point_id  integer references pickup_points (id) on delete set null,
  created_at       timestamptz not null default now()
);

create table subscriptions (
  id          bigint generated always as identity primary key,
  profile_id  bigint not null references profiles (id) on delete cascade,
  plan_id     text not null references plans (id),
  status      text not null default 'active' check (status in ('active', 'paused', 'cancelled')),
  started_on  date not null default current_date,
  renews_on   date
);
-- A person can only have one current plan.
create unique index one_current_subscription on subscriptions (profile_id) where status <> 'cancelled';

create table games (
  id              bigint generated always as identity primary key,
  slug            text not null unique,            -- for the URL: /games/wingspan
  bgg_id          integer unique,
  type            text not null default 'base' check (type in ('base', 'expansion')),
  base_game_id    bigint references games (id),
  name            text not null,
  name_es         text,                            -- only if the game has another name in Spanish
  description     text not null default '',
  description_es  text not null default '',
  image           text,
  publisher       text,
  designer        text,
  year            smallint,
  category        text not null check (category in ('family', 'strategy', 'party')),
  min_players     smallint not null check (min_players > 0),
  max_players     smallint not null,
  min_playtime    smallint check (min_playtime > 0),   -- minutes, approximate; empty if unknown
  max_playtime    smallint,
  min_age         smallint,
  weight          numeric(3,2) not null check (weight between 1 and 5),
  rating          numeric(4,2) check (rating between 0 and 10),
  created_at      timestamptz not null default now(),
  check (max_players >= min_players),
  check (max_playtime >= min_playtime),
  check ((min_playtime is null) = (max_playtime is null)),
  -- An expansion must name its base game, and a base game cannot have one.
  constraint expansion_has_base check ((type = 'expansion') = (base_game_id is not null)),
  constraint not_its_own_base check (base_game_id <> id)
);
create index on games (base_game_id);

-- Each physical box.
create table copies (
  id            bigint generated always as identity primary key,
  game_id       bigint not null references games (id),
  condition     text not null default 'new' check (condition in ('new', 'good', 'worn', 'damaged')),
  purchased_on  date,
  status        text not null default 'available'
                check (status in ('available', 'in_transit', 'rented', 'under_review', 'retired'))
);
create index on copies (game_id, status);

create table rentals (
  id               bigint generated always as identity primary key,
  profile_id       bigint not null references profiles (id),
  copy_id          bigint not null references copies (id),
  type             text not null check (type in ('single', 'plan')),
  status           text not null default 'on_the_way'
                   check (status in ('on_the_way', 'at_home', 'return_requested', 'closed', 'cancelled')),
  delivery_method  text not null check (delivery_method in ('pickup_point', 'home')),
  return_method    text check (return_method in ('pickup_point', 'home')),
  sent_on          date not null default current_date,
  due_on           date,                                 -- single rentals only
  returned_on      date,
  extended         boolean not null default false,
  price            numeric(6,2) not null default 0 check (price >= 0),
  deposit          numeric(6,2) not null default 0 check (deposit >= 0),
  issue            text,                                 -- what the store writes down
  check ((type = 'single') = (due_on is not null)),
  check (type = 'single' or (price = 0 and deposit = 0)),
  check (status <> 'closed' or returned_on is not null)
);
-- The same box cannot be in two open rentals at once.
create unique index one_open_rental on rentals (copy_id) where status not in ('closed', 'cancelled');
create index on rentals (profile_id, status);

create table queue_items (
  profile_id  bigint not null references profiles (id) on delete cascade,
  game_id     bigint not null references games (id) on delete cascade,
  position    integer not null,
  primary key (profile_id, game_id),
  -- Checked at the end, so several games can be reordered at once.
  unique (profile_id, position) deferrable initially deferred
);

-- Who pressed "Notify me" on each game.
create table waitlist (
  profile_id  bigint not null references profiles (id) on delete cascade,
  game_id     bigint not null references games (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (profile_id, game_id)
);

create table alerts (
  id          bigint generated always as identity primary key,
  profile_id  bigint not null references profiles (id) on delete cascade,
  game_id     bigint references games (id) on delete cascade,
  type        text not null check (type in ('copy_available', 'slot_free', 'deposit_released', 'new_arrival', 'at_pickup_point')),
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);
create index on alerts (profile_id, created_at desc);

-- The catalog as the website reads it: anything that can be calculated is not stored.
create view catalog as
select g.*,
       b.name as base_game_name,
       b.name_es as base_game_name_es,
       b.slug as base_game_slug,
       (select count(*) from copies c where c.game_id = g.id and c.status = 'available') as available_copies,
       (select p.id from plans p where p.max_weight >= g.weight order by p.max_weight limit 1) as minimum_plan,
       case when g.weight <= 2 then 3.90 when g.weight <= 3 then 5.90 else 7.90 end as weekly_price
from games g
left join games b on b.id = g.base_game_id;

commit;
