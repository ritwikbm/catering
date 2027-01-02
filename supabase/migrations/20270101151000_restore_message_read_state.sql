-- Historical messages have no recorded read state. Avoid a retroactive unread flood.
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS is_read boolean NOT NULL DEFAULT true;
ALTER TABLE public.messages ALTER COLUMN is_read SET DEFAULT false;
-- Existing participant SELECT policy applies. Only mark_messages_read changes this flag.
