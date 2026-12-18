# घर का खर्च · Home Expenses

**Open the app:** https://imsureo1.github.io/ghar-kharch/ (on iPhone: Safari → Share → Add to Home Screen)

A family expense recorder for the phone. Write or say what was spent ("doodh 60 cash"); it understands English, Hinglish and हिंदी,
files it under the right category and person, and shows the day, week, month or year on a real-time Earth.

* **Works offline.** After the first visit the app and its Earth pictures are kept on the phone. Entries are saved on the phone first and sync later.
* **Family sync.** Sign in with an email code. The first account becomes the admin; everyone else asks to join and the admin accepts or discards the request in Settings.
* **Real Earth.** The sun is where it really is (by the phone's clock). With internet, the clouds are today's real clouds (updated every 3 hours).

## Setup (one time)

1. **Supabase** (free): create a project, open *SQL Editor*, paste [`supabase/setup.sql`](supabase/setup.sql), Run.
2. *Authentication → Emails → SMTP Settings*: switch on custom SMTP (for example Gmail: `smtp.gmail.com`, port 465, your Gmail address, a Google *App password*). Without it Supabase only emails the project owner.
3. *Authentication → Emails → Templates*: in **Magic link** and **Confirm signup**, put the code in the email: `Your code: {{ .Token }}`.
4. Put the *Project URL* and the *publishable key* (Project Settings → API Keys) into `config.js`. Both are public by design; the database rules protect the data. Never put the database password or a secret key here.
5. Open the site, sign in first (you become the admin), then share the link with the family.

On iPhone: open in Safari → Share → **Add to Home Screen**.

## Files

* `index.html` — the whole app (styles and code inline)
* `sw.js` — the offline helper (service worker)
* `tex/` — Earth pictures (NASA Blue Marble, Black Marble; Solar System Scope); `sky.bin` (41,000 real stars) and `mw.jpg` (the Milky Way)
* `vendor/supabase.js` — supabase-js 2.120.0
* `supabase/setup.sql` — tables, rules and triggers

Credits: NASA Blue Marble Next Generation & Black Marble; Solar System Scope textures (CC BY 4.0); Live Cloud Maps by Matt Eason (CC0) — contains modified EUMETSAT data; Lucide icons (ISC); stars and the Milky Way from the Hipparcos catalogue via d3-celestial © Olaf Frohn (BSD 3-Clause), rebuilt with `tools/sky.py`.

## Categories inside categories

Every expense keeps one category, as before. Categories sit in groups (Food, Home, Bills, Travel, Health, Education,
Shopping, Money, Gifts & Puja, Fun, Other), and inside a category the app reads *what* it was from the words written —
"Pepsi 40" is Food › Eating Out › Cold Drinks › Pepsi — so old entries fall into place too and nothing new is stored.
In Reports, tap a group and it grows into its own page; keep going down to the entries. In Edit, the category is chosen
the same way.

* `source/src/js/01b_words.js` — the categories and their words (about 2,400), and the matcher
* `source/src/js/01c_items_*.js` — what is inside each category: about 190 items and 500 kinds, 4,800 more words
  (Hinglish, English, हिंदी and brand names). One line per item, its kinds indented under it:
  `Cold Drinks = cold drink, soft drink, …` then `  Pepsi = pepsi, पेप्सी`
* `source/src/js/01d_tree.js` — the groups, and the reading of items and kinds

## Checking the app (the bug hunt)

`tools/hunt.py` opens the app at eight phone sizes and puts it through the awkward things an iPhone does (safe areas
arriving late, the page changing height without a resize event, the keyboard, turning the phone) and through every screen
(the dial's levels, the planet view in and out, Settings, Reports, editing), then checks that nothing is out of step —
including that the mic stays where it is when pressed, and that the note after a save (with Undo) never covers the typing box.
Run it after a change: `python3 build.py`, serve `site/` on port 8766, then `python3 tools/hunt.py`.
