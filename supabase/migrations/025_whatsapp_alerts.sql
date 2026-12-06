-- WhatsApp alerts are opt-in per person (WhatsApp's rules); the number is profiles.phone.
alter table public.profiles add column if not exists whatsapp_alerts boolean not null default false;
