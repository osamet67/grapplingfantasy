-- Add expires_at column to draft_nominations
ALTER TABLE public.draft_nominations
ADD COLUMN expires_at TIMESTAMP WITH TIME ZONE;

-- Update existing active nominations to expire 6 hours from now (if any)
UPDATE public.draft_nominations
SET expires_at = now() + interval '6 hours'
WHERE status = 'active' AND expires_at IS NULL;