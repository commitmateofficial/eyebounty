-- Allow public (anonymous) read access to active opportunities
-- This enables the landing page to display featured campaigns without authentication

CREATE POLICY "Anyone can view active opportunities"
ON public.opportunities FOR SELECT
TO anon, authenticated
USING (status = 'active');
