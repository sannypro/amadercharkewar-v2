
-- Remove the old 10-arg overload; PostgREST cannot disambiguate overloaded RPCs with defaults.
-- The 11-arg version (with _email) fully replaces it.
DROP FUNCTION public.submit_complaint(text, text, text, uuid, text, boolean, boolean, text, text, text);
