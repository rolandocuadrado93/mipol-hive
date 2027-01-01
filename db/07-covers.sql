-- MIPOL HIVE · pictures of the boxes. Run once, after 06-payments.sql.
-- Each game has two files in public/covers: "azul.webp" (the whole box) and "azul-front.webp" (only the front).
-- Here we save the part they have in common. Games without a picture keep their initials.

update games
set image = '/covers/' || slug
where slug in ('azul', 'catan', 'dixit', 'wingspan', 'codenames', 'terraforming-mars', 'gloomhaven', 'carcassonne', 'wingspan-european-expansion');
