ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS image_url text;
COMMENT ON COLUMN public.projects.image_url IS 'Optional permanent site-media image URL for project presentation.';