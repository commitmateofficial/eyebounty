-- Create view tracking history table
CREATE TABLE public.view_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  view_count INTEGER NOT NULL DEFAULT 0,
  recorded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.view_history ENABLE ROW LEVEL SECURITY;

-- Create policies for view_history
CREATE POLICY "Users can view view history for their applications" 
ON public.view_history 
FOR SELECT 
USING (
  application_id IN (
    SELECT id FROM public.applications WHERE creator_id = auth.uid()
  )
);

CREATE POLICY "Brands can view view history for their opportunities" 
ON public.view_history 
FOR SELECT 
USING (
  opportunity_id IN (
    SELECT id FROM public.opportunities WHERE brand_id = auth.uid()
  )
);

CREATE POLICY "System can insert view history" 
ON public.view_history 
FOR INSERT 
WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX idx_view_history_application_id ON public.view_history(application_id);
CREATE INDEX idx_view_history_opportunity_id ON public.view_history(opportunity_id);
CREATE INDEX idx_view_history_recorded_at ON public.view_history(recorded_at DESC);

-- Create function to automatically insert view history when application view_count is updated
CREATE OR REPLACE FUNCTION public.insert_view_history()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only insert if view_count has actually changed and is greater than 0
  IF NEW.view_count != OLD.view_count AND NEW.view_count > 0 THEN
    INSERT INTO public.view_history (
      application_id,
      opportunity_id,
      view_count,
      recorded_at
    ) VALUES (
      NEW.id,
      NEW.opportunity_id,
      NEW.view_count,
      now()
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger to automatically track view history
CREATE TRIGGER track_view_history_trigger
AFTER UPDATE ON public.applications
FOR EACH ROW
EXECUTE FUNCTION public.insert_view_history();

-- Enable realtime for view_history table
ALTER TABLE public.view_history REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.view_history;