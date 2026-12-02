/* The family server. Fill both from Supabase → Project Settings → API Keys.
   Both are meant to be public — the database rules (supabase/setup.sql) protect the data. Never put the database password
   or the "secret" key here. Leave them empty and the app works on each phone on its own (you can also paste them in
   Settings → Server). */
window.GK_CONFIG = {
  supabaseUrl: '',
  supabaseKey: ''
};
