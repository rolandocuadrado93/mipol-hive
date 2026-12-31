-- MIPOL HIVE · the deposit depends on the game. Run once, after 04-rentals.sql.

begin;

-- What it costs to buy the box again, in euros. Only the store uses it; the website shows the deposit.
alter table games add column value numeric(6,2) check (value > 0);

-- Approximate: change them whenever you like.
update games g set value = v.value
from (values ('azul', 40), ('catan', 45), ('dixit', 35), ('wingspan', 60), ('codenames', 20), ('terraforming-mars', 70),
             ('gloomhaven', 140), ('carcassonne', 35), ('wingspan-european-expansion', 30)) as v (slug, value)
where g.slug = v.slug;

update games set value = 40 where value is null;      -- any other game
alter table games alter column value set not null;    -- from now on, every game needs one

-- "g.*" was fixed when the view was created, so it has to be created again to see the new column.
-- The deposit is half the value, rounded up to the next 5, and never less than 10.
drop view catalog;
create view catalog as
select g.*,
       b.name as base_game_name,
       b.name_es as base_game_name_es,
       b.slug as base_game_slug,
       (select count(*) from copies c where c.game_id = g.id and c.status = 'available' and c.demo_profile_id is null) as available_copies,
       (select p.id from plans p where p.max_weight >= g.weight order by p.max_weight limit 1) as minimum_plan,
       case when g.weight <= 2 then 3.90 when g.weight <= 3 then 5.90 else 7.90 end as weekly_price,
       greatest(10, ceil(g.value / 10) * 5) as deposit
from games g
left join games b on b.id = g.base_game_id;

commit;
