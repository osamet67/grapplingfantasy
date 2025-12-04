-- Add column to track if 1-hour warning was sent
ALTER TABLE public.draft_nominations 
ADD COLUMN IF NOT EXISTS one_hour_warning_sent boolean NOT NULL DEFAULT false;