-- MIPOL HIVE · single rentals of 1 to 4 weeks. Run once, after 07-covers.sql.

begin;

-- How many weeks have been paid, extensions included. Games of a plan do not use it.
alter table rentals add column weeks integer not null default 1 check (weeks between 1 and 4);

-- Until now, a rental could be extended once, by one week.
update rentals set weeks = 2 where extended;

commit;

-- "extended" is not used any more, but the website that is online still reads it.
-- When the new version is online and working, you can remove it:
-- alter table rentals drop column extended;
