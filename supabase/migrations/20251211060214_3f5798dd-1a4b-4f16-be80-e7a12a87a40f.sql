-- Add column to track when daily turn reminders were last sent
ALTER TABLE public.leagues
ADD COLUMN IF NOT EXISTS last_turn_reminder_sent timestamp with time zone;