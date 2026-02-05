BEGIN;

INSERT INTO categories (name) VALUES
  ('Tónleikar'),
  ('Íþróttir'),
  ('Leikhús'),
  ('Uppistand')
ON CONFLICT (name) DO NOTHING;

INSERT INTO venues (name, address, city, capacity) VALUES
  ('Harpa', 'Austurbakki 2', 'Reykjavík', 1800),
  ('Laugardalshöll', 'Engjavegur 8', 'Reykjavík', 11000),
  ('Háskólabíó', 'Hagatorg', 'Reykjavík', 900),
  ('Skautahöll Akureyrar', 'Skautahöllin 1', 'Akureyri', 2500)
ON CONFLICT DO NOTHING;

INSERT INTO users (full_name, email, password_hash)
VALUES ('Seed User', 'seed@example.com', crypt('Password123!', gen_salt('bf')))
ON CONFLICT (email) DO NOTHING;


WITH category_ids AS (
  SELECT id, name FROM categories
),
venue_ids AS (
  SELECT id, name FROM venues
)
INSERT INTO events (title, description, starts_at, venue_id, category_id)
SELECT
  e.title,
  e.description,
  e.starts_at,
  v.id,
  c.id
FROM (
  VALUES
    ('Gamall viðburður', 'Þessi viðburður er liðinn og á ekki að leyfa bókanir.', date_trunc('day', now()) - interval '3 days' + time '19:15'),
    ('Kórtónleikar í Hörpu', 'Fallegir kórtónleikar, frábær stemming.', date_trunc('day', now()) + interval '10 days' + time '18:30'),
    ('Uppistand', 'Uppistand með topp fólki. Tveir spæsí og gestir.', date_trunc('day', now()) + interval '20 days' + time '20:15'),
    ('Íþróttaleikur', 'Stór leikur með mikilli eftirspurn. Komdu tímanlega.', date_trunc('day', now()) + interval '30 days' + time '19:45')
) AS e(title, description, starts_at)
JOIN venue_ids v ON v.name = CASE
  WHEN e.title = 'Kórtónleikar í Hörpu' THEN 'Harpa'
  WHEN e.title = 'Uppistand' THEN 'Háskólabíó'
  WHEN e.title = 'Íþróttaleikur' THEN 'Laugardalshöll'
  ELSE 'Harpa'
END
JOIN category_ids c ON c.name = CASE
  WHEN e.title = 'Kórtónleikar í Hörpu' THEN 'Tónleikar'
  WHEN e.title = 'Uppistand' THEN 'Uppistand'
  WHEN e.title = 'Íþróttaleikur' THEN 'Íþróttir'
  ELSE 'Leikhús'
END
ON CONFLICT DO NOTHING;


INSERT INTO ticket_types (event_id, name, price_cents, total_quantity, remaining_quantity)
SELECT
  ev.id,
  'General',
  CASE ev.title
    WHEN 'Kórtónleikar í Hörpu' THEN 1200000
    WHEN 'Uppistand' THEN 900000
    WHEN 'Íþróttaleikur' THEN 1500000
    ELSE 1000000
  END,
  100,
  100
FROM events ev
WHERE ev.title IN ('Kórtónleikar í Hörpu', 'Uppistand', 'Íþróttaleikur')
ON CONFLICT DO NOTHING;

INSERT INTO ticket_types (event_id, name, price_cents, total_quantity, remaining_quantity)
SELECT
  ev.id,
  'VIP',
  CASE ev.title
    WHEN 'Kórtónleikar í Hörpu' THEN 2000000
    WHEN 'Uppistand' THEN 1400000
    ELSE 1800000
  END,
  20,
  20
FROM events ev
WHERE ev.title IN ('Kórtónleikar í Hörpu', 'Uppistand')
ON CONFLICT DO NOTHING;

INSERT INTO ticket_types (event_id, name, price_cents, total_quantity, remaining_quantity)
SELECT ev.id, 'General', 700000, 50, 50
FROM events ev
WHERE ev.title = 'Gamall viðburður'
ON CONFLICT DO NOTHING;

COMMIT;
