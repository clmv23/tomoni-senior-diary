// Runs the real migration in a throwaway in-memory Postgres and checks the
// security rules. The auth and storage schemas are small stand-ins for the
// ones Supabase provides. Run with: npm run test:db
import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const ANA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BEN = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const E1 = "11111111-1111-4111-8111-111111111111";
const E2 = "22222222-2222-4222-8222-222222222222";
const CAP = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const COPY = `${ANA}/${CAP}/${E1}/photo-0`;
let db;

async function as(user, sql, params = [], operation = "") {
  await db.query("select set_config('test.uid', $1, false), set_config('test.op', $2, false)", [user ?? "", operation]);
  await db.exec(`set role ${user ? "authenticated" : "anon"}`);
  try {
    return (await db.query(sql, params)).rows;
  } finally {
    await db.exec("reset role");
  }
}
const admin = async (sql, params) => (await db.query(sql, params)).rows;
const upload = (user, bucket, name) =>
  as(user, "insert into storage.objects (bucket_id, name) values ($1, $2)", [bucket, name]);
const seal = (user = ANA, { id = CAP, date = "2999-01-01", entries = [E1], title = "Later", letter = "Hello" } = {}) =>
  as(user, "select public.seal_capsule($1, $2, $3, $4::text::date, $5::uuid[])", [id, title, letter, date, entries]);
const soon = async (days) =>
  (await admin("select ((now() at time zone 'Asia/Manila')::date + $1::int)::text as d", [days]))[0].d;
const sealNow = async (opts = {}) => seal(ANA, { date: await soon(30), ...opts });
const openCapsule = () => admin("update public.capsules set open_at = now() - interval '1 second'");
const count = async (user, table) => (await as(user, `select * from ${table}`)).length;

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema storage;
    grant usage on schema auth, storage, public to anon, authenticated;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean,
      file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(),
      bucket_id text, name text, created_at timestamptz default now(), unique (bucket_id, name));
    alter table storage.objects enable row level security;
    grant all on storage.objects to anon, authenticated;
    create function storage.foldername(name text) returns text[] language sql immutable as
      $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
    create function storage.operation() returns text language sql stable as
      $$ select current_setting('test.op', true) $$;
    -- Supabase projects may give these roles broad access by default.
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
  `);
  for (const file of ["0001_init.sql", "0002_delete_capsule.sql"])
    await db.exec(await readFile(new URL(`../migrations/${file}`, import.meta.url), "utf8"));
});
after(() => db.close());

beforeEach(async () => {
  await db.exec("delete from auth.users; delete from storage.objects;");
  await admin("insert into auth.users values ($1), ($2)", [ANA, BEN]);
  await as(ANA, `insert into public.diary_entries (id, title, body, entry_date, mood) values
    ($1, 'One', 'First body', '2026-12-01', 'happy'), ($2, 'Two', 'Second body', '2026-12-02', 'calm')`, [E1, E2]);
  await upload(ANA, "diary-media", `${ANA}/${E1}/photo-0`);
  await as(ANA, "insert into public.entry_media (entry_id, kind, size_bytes) values ($1, 'photo', 100)", [E1]);
  await upload(ANA, "capsule-media", COPY);
});

test("every table has RLS on", async () => {
  const off = await admin(`select relname from pg_class where relkind = 'r'
    and relnamespace = 'public'::regnamespace and not relrowsecurity`);
  assert.deepEqual(off, []);
});

test("both buckets are private", async () => {
  assert.deepEqual(await admin("select public from storage.buckets"), [{ public: false }, { public: false }]);
});

test("a logged-out visitor can read and seal nothing", async () => {
  for (const t of ["diary_entries", "entry_media", "capsules", "capsule_letters", "capsule_entries", "capsule_media"])
    await assert.rejects(as(null, `select * from public.${t}`), /permission denied/);
  await assert.rejects(seal(null), /permission denied/);
});

test("another user cannot read, edit or delete an entry", async () => {
  assert.equal(await count(BEN, "public.diary_entries"), 0);
  assert.equal(await count(BEN, "public.entry_media"), 0);
  assert.equal(await count(BEN, "storage.objects"), 0);
  await as(BEN, "update public.diary_entries set title = 'hacked'");
  await as(BEN, "delete from public.diary_entries");
  await as(BEN, "delete from storage.objects");
  assert.deepEqual((await as(ANA, "select title from public.diary_entries order by title")).map((r) => r.title), ["One", "Two"]);
  assert.equal((await admin("select * from storage.objects")).length, 2);
});

test("another user cannot attach media or files to someone's entry", async () => {
  await assert.rejects(as(BEN, "insert into public.entry_media (entry_id, kind, size_bytes) values ($1, 'voice', 1)", [E1]));
  await assert.rejects(upload(BEN, "diary-media", `${ANA}/${E1}/photo-1`), /row-level security/);
  await assert.rejects(upload(BEN, "diary-media", `${BEN}/${E1}/photo-1`), /row-level security/);
});

test("entries cannot be given to another user", async () => {
  await assert.rejects(as(ANA, "update public.diary_entries set user_id = $1", [BEN]), /permission denied/);
  await assert.rejects(as(ANA, "insert into public.diary_entries (user_id, title, entry_date, mood) values ($1, 'x', '2026-01-01', 'sad')", [BEN]), /permission denied/);
});

test("diary limits are enforced", async () => {
  const add = (body, date) => as(ANA, "insert into public.diary_entries (title, body, entry_date, mood) values ('x', $1, $2::text::date, 'sad')", [body, date]);
  await add("x".repeat(5000), "2026-12-05");
  await assert.rejects(add("x".repeat(5001), "2026-12-06"), /check constraint/);
  await assert.rejects(add("again", "2026-12-05"), /unique constraint/);
  const media = (kind, position, duration) =>
    as(ANA, "insert into public.entry_media (entry_id, kind, position, duration_seconds, size_bytes) values ($1, $2, $3, $4, 1)", [E2, kind, position, duration]);
  await media("photo", 2, null);
  await assert.rejects(media("photo", 3, null), /check constraint/);
  await assert.rejects(media("voice", 0, 181), /check constraint/);
  await assert.rejects(media("video", 0, 61), /check constraint/);
  await assert.rejects(media("video", 0, null), /check constraint/);
  await media("voice", 0, 180);
  await media("video", 0, 60);
  await assert.rejects(media("video", 1, 10), /check constraint/);
  await assert.rejects(upload(ANA, "diary-media", `${ANA}/${E1}/photo-3`), /row-level security/);
});

test("a sealed capsule shows only its title and dates", async () => {
  await sealNow();
  assert.deepEqual(Object.keys((await as(ANA, "select * from public.capsules"))[0]).sort(), ["id", "open_at", "sealed_at", "title", "user_id"]);
  for (const t of ["capsule_letters", "capsule_entries", "capsule_media"])
    assert.equal(await count(ANA, `public.${t}`), 0, t);
  assert.equal((await as(ANA, "select * from storage.objects where bucket_id = 'capsule-media'")).length, 0);
});

test("the owner can read everything after the open date, others still cannot", async () => {
  await sealNow({ entries: [E2, E1] });
  await openCapsule();
  assert.equal((await as(ANA, "select letter from public.capsule_letters"))[0].letter, "Hello");
  assert.deepEqual((await as(ANA, "select title from public.capsule_entries order by position")).map((r) => r.title), ["One", "Two"]);
  assert.equal((await as(ANA, "select path from public.capsule_media"))[0].path, COPY);
  assert.equal((await as(ANA, "select * from storage.objects where bucket_id = 'capsule-media'")).length, 1);
  for (const t of ["public.capsules", "public.capsule_letters", "public.capsule_entries", "public.capsule_media", "storage.objects"])
    assert.equal(await count(BEN, t), 0, t);
});

test("later diary edits and deletes do not change the capsule", async () => {
  await sealNow();
  await as(ANA, "update public.diary_entries set body = 'changed' where id = $1", [E1]);
  await as(ANA, "delete from public.diary_entries where id = $1", [E1]);
  await openCapsule();
  assert.equal((await as(ANA, "select body from public.capsule_entries"))[0].body, "First body");
  assert.equal(await count(ANA, "public.capsule_media"), 1);
});

test("nobody can edit a sealed capsule or write to it directly", async () => {
  await sealNow();
  for (const sql of [
    "update public.capsules set open_at = now()",
    "update public.capsules set title = 'x'",
    "update public.capsule_letters set letter = 'x'",
    "update public.capsule_entries set body = 'x'",
    "delete from public.capsule_letters",
    `insert into public.capsules (id, user_id, title, open_at) values (gen_random_uuid(), '${ANA}', 'x', now())`,
    `insert into public.capsule_letters values ('${CAP}', 'x')`,
  ]) await assert.rejects(as(ANA, sql), /permission denied/, sql);
  await assert.rejects(sealNow(), /unique constraint/);
});

test("files of a sealed capsule cannot be added, replaced or deleted", async () => {
  await as(ANA, "insert into public.entry_media (entry_id, kind, size_bytes) values ($1, 'photo', 1)", [E2]);
  await sealNow();
  await assert.rejects(upload(ANA, "capsule-media", `${ANA}/${CAP}/${E2}/photo-0`), /row-level security/);
  await as(ANA, "update storage.objects set name = 'moved' where bucket_id = 'capsule-media'");
  await as(ANA, "delete from storage.objects where bucket_id = 'capsule-media'", [], "storage.object.delete_many");
  assert.equal((await admin("select * from storage.objects where name = $1", [COPY])).length, 1);
});

test("a failed seal saves nothing", async () => {
  const cases = [
    [{ date: await soon(0) }, /invalid_open_date/],
    [{ date: "2999-01-01" }, /invalid_open_date/],
    [{ entries: [E1, BEN] }, /entry_not_found/],
    [{ title: "  " }, /check constraint/],
    [{ letter: "" }, /check constraint/],
  ];
  for (const [opts, error] of cases) await assert.rejects(sealNow(opts), error);
  await admin("delete from storage.objects where name = $1", [COPY]);
  await assert.rejects(sealNow(), /media_copy_missing/);
  for (const t of ["capsules", "capsule_letters", "capsule_entries", "capsule_media"])
    assert.equal((await admin(`select * from public.${t}`)).length, 0, t);
});

test("a user cannot seal another user's entries", async () => {
  await assert.rejects(seal(BEN, { date: await soon(1) }), /entry_not_found/);
});

test("it opens at 12:00 AM Philippine time", async () => {
  await sealNow({ date: await soon(1) });
  const [r] = await as(ANA, "select (open_at at time zone 'Asia/Manila')::text as t from public.capsules");
  assert.equal(r.t, `${await soon(1)} 00:00:00`);
});

test("only the owner can delete a capsule, and its locked files stay unreadable", async () => {
  await sealNow();
  await as(BEN, "delete from public.capsules");
  assert.equal(await count(ANA, "public.capsules"), 1);
  await as(ANA, "delete from public.capsules");
  for (const t of ["capsules", "capsule_letters", "capsule_entries", "capsule_media"])
    assert.equal((await admin(`select * from public.${t}`)).length, 0, t);
  const files = "select * from storage.objects where bucket_id = 'capsule-media'";
  assert.equal((await as(ANA, files)).length, 0);
  // Old leftovers cannot be sealed again with an earlier date.
  await admin("update storage.objects set created_at = now() - interval '2 hours'");
  await assert.rejects(sealNow({ date: await soon(1) }), /media_copy_missing/);
  await as(ANA, "delete from storage.objects where bucket_id = 'capsule-media'", [], "storage.object.delete_many");
  assert.equal((await admin(files)).length, 0);
});

test("delete_capsule removes only your own capsule and returns its files", async () => {
  const remove = (user) => as(user, "select public.delete_capsule($1) as paths", [CAP]);
  await sealNow();
  await assert.rejects(remove(null), /permission denied/);
  assert.deepEqual(await remove(BEN), [{ paths: [] }]);
  assert.equal(await count(ANA, "public.capsules"), 1);
  assert.deepEqual(await remove(ANA), [{ paths: [COPY] }]);
  for (const t of ["capsules", "capsule_letters", "capsule_entries", "capsule_media"])
    assert.equal((await admin(`select * from public.${t}`)).length, 0, t);
  assert.deepEqual(await remove(ANA), [{ paths: [] }]);
});
