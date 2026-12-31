-- MIPOL HIVE · accounts. Run once, after 01-schema.sql and 02-sample-data.sql.
-- These tables belong to Better Auth, the login library, which expects exactly these names.
-- Names with capital letters need "double quotes" in PostgreSQL.

begin;

-- Who can log in.
create table "user" (
  "id"             text primary key,
  "name"           text not null,
  "email"          text not null unique,
  "emailVerified"  boolean not null,
  "image"          text,
  "createdAt"      timestamptz not null default current_timestamp,
  "updatedAt"      timestamptz not null default current_timestamp,
  "isAnonymous"    boolean                                     -- true for guests
);

-- Each device where someone is logged in. The cookie in the browser holds the token.
create table "session" (
  "id"         text primary key,
  "expiresAt"  timestamptz not null,
  "token"      text not null unique,
  "createdAt"  timestamptz not null default current_timestamp,
  "updatedAt"  timestamptz not null,
  "ipAddress"  text,
  "userAgent"  text,
  "userId"     text not null references "user" ("id") on delete cascade
);
create index "session_userId_idx" on "session" ("userId");

-- How each person logs in: with a password or with Google. The password is never stored, only its hash.
create table "account" (
  "id"                     text primary key,
  "accountId"              text not null,
  "providerId"             text not null,
  "userId"                 text not null references "user" ("id") on delete cascade,
  "accessToken"            text,
  "refreshToken"           text,
  "idToken"                text,
  "accessTokenExpiresAt"   timestamptz,
  "refreshTokenExpiresAt"  timestamptz,
  "scope"                  text,
  "password"               text,
  "createdAt"              timestamptz not null default current_timestamp,
  "updatedAt"              timestamptz not null
);
create index "account_userId_idx" on "account" ("userId");

-- Short-lived codes, for example while someone is on the Google page.
create table "verification" (
  "id"          text primary key,
  "identifier"  text not null,
  "value"       text not null,
  "expiresAt"   timestamptz not null,
  "createdAt"   timestamptz not null default current_timestamp,
  "updatedAt"   timestamptz not null default current_timestamp
);
create index "verification_identifier_idx" on "verification" ("identifier");

-- How many times each visitor has tried to log in, to stop abuse.
create table "rateLimit" (
  "id"           text primary key,
  "key"          text not null unique,
  "count"        integer not null,
  "lastRequest"  bigint not null
);

-- Our profile hangs from the login: if the login is deleted, so is the profile.
alter table profiles add constraint profiles_auth_id_fkey foreign key (auth_id) references "user" ("id") on delete cascade;

commit;
