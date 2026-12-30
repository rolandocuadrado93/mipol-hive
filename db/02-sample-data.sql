-- MIPOL HIVE · sample data. Run after 01-schema.sql.
-- Weights are approximate: the BoardGameGeek import will replace them.

begin;

insert into plans (id, name, name_es, max_games, max_weight, price) values
  ('scout',  'Scout', 'Exploradora',  1, 2.5, 9.90),
  ('worker', 'Worker', 'Obrera', 2, 3.5, 17.90),
  ('queen',  'Queen', 'Reina',  3, 5,   27.90);

insert into pickup_points (name, name_es, opening_hours, opening_hours_es) values
  ('Downtown Point', 'Punto Centro', 'Monday to Saturday, 10:00 am to 8:00 pm', 'Lunes a sábado, de 10:00 a 20:00'),
  ('North Point', 'Punto Norte', 'Monday to Friday, 9:00 am to 7:00 pm', 'Lunes a viernes, de 9:00 a 19:00'),
  ('Station Locker', 'Taquilla Estación', 'Open 24 hours', 'Abierta las 24 horas');

insert into games (slug, bgg_id, name, name_es, category, min_players, max_players, min_playtime, max_playtime, min_age, weight, description, description_es) values
  ('azul', 230802, 'Azul', null, 'family', 2, 4, 30, 45, 8, 1.8, 'Draft tiles from the center of the table and decorate the palace wall. Five minutes to explain, and tense right to the end.',
   'Coge azulejos del centro de la mesa y decora el muro del palacio. Las reglas se explican en cinco minutos y las partidas son muy tensas.'),
  ('catan', 13, 'Catan', null, 'family', 3, 4, 60, 120, 10, 2.3, 'Settle an island, trade with everyone else and build roads and towns. The classic way into modern board games.',
   'Coloniza una isla, negocia con el resto y construye pueblos y caminos. El clásico para empezar a jugar en serio.'),
  ('dixit', 39856, 'Dixit', null, 'party', 3, 8, 30, 30, 8, 1.2, 'Give a clue about an illustrated card so the others can find it. Not too clear, not too odd: that''s the fun of it.',
   'Da una pista sobre una carta ilustrada para que los demás la encuentren. Ni muy clara ni muy rara: ahí está la gracia.'),
  ('wingspan', 266192, 'Wingspan', null, 'strategy', 1, 5, 40, 70, 10, 2.5, 'Attract birds to your habitats and chain their powers. Lovely to look at, and deeper than it seems.',
   'Atrae aves a tus hábitats y encadena sus poderes. Precioso de ver y más profundo de lo que parece.'),
  ('codenames', 178900, 'Codenames', 'Código Secreto', 'party', 2, 8, 15, 15, 10, 1.3, 'Two teams, one-word clues and plenty of ways to mess it up. Perfect for big groups.',
   'Dos equipos, una palabra de pista y muchas formas de liarla. Perfecto para grupos grandes.'),
  ('terraforming-mars', 167791, 'Terraforming Mars', null, 'strategy', 1, 5, 120, 120, 12, 3.3, 'Run a corporation and make Mars habitable: oxygen, oceans, cities and lots of cards.',
   'Dirige una corporación y vuelve Marte habitable: oxígeno, océanos, ciudades y muchas cartas.'),
  ('gloomhaven', 174430, 'Gloomhaven', null, 'strategy', 1, 4, 60, 120, 14, 3.9, 'A dungeon campaign with dozens of scenarios. A huge box for groups that keep coming back.',
   'Campaña de mazmorras con decenas de escenarios. Una caja enorme para grupos con constancia.'),
  ('carcassonne', 822, 'Carcassonne', null, 'family', 2, 5, 35, 35, 7, 1.9, 'Place tiles, build cities and roads, and choose where your meeples go.',
   'Coloca losetas, construye ciudades y caminos, y reparte tus meeples con cabeza.');

insert into games (slug, bgg_id, type, base_game_id, name, name_es, category, min_players, max_players, min_playtime, max_playtime, min_age, weight, description, description_es)
select 'wingspan-european-expansion', 290448, 'expansion', id, 'Wingspan: European Expansion', 'Wingspan: Expansión Europa', 'strategy', 1, 5, 40, 70, 10, 2.4, 'Adds European birds and new powers to your games of Wingspan.',
  'Suma aves europeas y poderes nuevos a tus partidas de Wingspan.'
from games where slug = 'wingspan';

-- Boxes of each game.
insert into copies (game_id, condition, purchased_on)
select g.id, case when n = 1 then 'good' else 'new' end, date '2026-11-02'
from (values ('azul', 3), ('catan', 2), ('dixit', 4), ('wingspan', 1), ('codenames', 5), ('terraforming-mars', 1),
             ('gloomhaven', 1), ('carcassonne', 3), ('wingspan-european-expansion', 2)) as c (slug, amount)
join games g using (slug)
cross join lateral generate_series(1, c.amount) as n;

-- A customer with the only Terraforming Mars, about to return it: this gives the store something to check.
insert into profiles (name, email, pickup_point_id)
select 'Lucía Martín', 'lucia@example.com', id from pickup_points where name = 'Downtown Point';

insert into rentals (profile_id, copy_id, type, status, delivery_method, return_method, sent_on, due_on, price, deposit)
select p.id, c.id, 'single', 'return_requested', 'pickup_point', 'pickup_point', current_date - 8, current_date - 1, 7.90, 20
from profiles p, copies c join games g on g.id = c.game_id
where p.email = 'lucia@example.com' and g.slug = 'terraforming-mars';

update copies set status = 'in_transit'
where id in (select copy_id from rentals where status = 'return_requested');

commit;
