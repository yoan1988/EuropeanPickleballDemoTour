insert into public.ui_translations (key, locale, value) values
  ('home.hero.ctaEvent', 'en', 'Find an Event')
on conflict (key, locale) do update set value = excluded.value, updated_at = now();
