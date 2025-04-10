
import { supabase } from '@/integrations/supabase/client';
import { Database } from '@/integrations/supabase/types';
import { Opportunity, Application } from '@/types/database.types';

// Define types that match the Supabase schema
type Tables = Database['public']['Tables'];
type OpportunityRow = Tables['opportunities']['Row'];
type ApplicationRow = Tables['applications']['Row'];

// Opportunities
export async function fetchOpportunities(): Promise<Opportunity[]> {
  const { data, error } = await supabase
    .from('opportunities')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching opportunities:', error);
    throw error;
  }

  return (data || []) as Opportunity[];
}

export async function fetchOpportunityById(id: string): Promise<Opportunity | null> {
  const { data, error } = await supabase
    .from('opportunities')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') { // PGRST116 is the "not found" error
    console.error('Error fetching opportunity:', error);
    throw error;
  }

  return data as Opportunity;
}

export async function createOpportunity(opportunity: Omit<Opportunity, 'id' | 'created_at'>): Promise<Opportunity> {
  const { data, error } = await supabase
    .from('opportunities')
    .insert([opportunity as Tables['opportunities']['Insert']])
    .select()
    .single();

  if (error) {
    console.error('Error creating opportunity:', error);
    throw error;
  }

  return data as Opportunity;
}

export async function updateOpportunity(id: string, updates: Partial<Opportunity>): Promise<Opportunity> {
  const { data, error } = await supabase
    .from('opportunities')
    .update(updates as Tables['opportunities']['Update'])
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating opportunity:', error);
    throw error;
  }

  return data as Opportunity;
}

// Applications
export async function fetchApplicationsByOpportunity(opportunityId: string): Promise<Application[]> {
  const { data, error } = await supabase
    .from('applications')
    .select('*')
    .eq('opportunity_id', opportunityId)
    .order('applied_at', { ascending: false });

  if (error) {
    console.error('Error fetching applications:', error);
    throw error;
  }

  return (data || []) as Application[];
}

export async function fetchApplicationsByCreator(creatorId: string): Promise<Application[]> {
  const { data, error } = await supabase
    .from('applications')
    .select('*, opportunities(*)')
    .eq('creator_id', creatorId)
    .order('applied_at', { ascending: false });

  if (error) {
    console.error('Error fetching creator applications:', error);
    throw error;
  }

  return (data || []) as Application[];
}

export async function createApplication(application: Omit<Application, 'id' | 'applied_at' | 'view_count' | 'earned_amount'>): Promise<Application> {
  const newApplication = {
    ...application,
    view_count: 0,
    earned_amount: 0,
    status: 'pending',
  } as Tables['applications']['Insert'];

  const { data, error } = await supabase
    .from('applications')
    .insert([newApplication])
    .select()
    .single();

  if (error) {
    console.error('Error creating application:', error);
    throw error;
  }

  return data as Application;
}

export async function updateApplicationStatus(
  id: string, 
  status: 'approved' | 'rejected', 
  notes?: string
): Promise<Application> {
  const updates = {
    status,
    notes,
    reviewed_at: new Date().toISOString(),
  } as Tables['applications']['Update'];

  const { data, error } = await supabase
    .from('applications')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating application status:', error);
    throw error;
  }

  return data as Application;
}

// New function to allow brands to edit their opportunities
export async function fetchBrandOpportunities(brandId: string): Promise<Opportunity[]> {
  const { data, error } = await supabase
    .from('opportunities')
    .select('*')
    .eq('brand_id', brandId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching brand opportunities:', error);
    throw error;
  }

  return (data || []) as Opportunity[];
}

// New function to upload content for an application
export async function uploadApplicationContent(
  applicationId: string,
  contentUrl: string,
  socialMediaLink: string
): Promise<Application> {
  const updates = {
    content_url: contentUrl,
    social_media_link: socialMediaLink,
    updated_at: new Date().toISOString(),
  } as Tables['applications']['Update'];

  const { data, error } = await supabase
    .from('applications')
    .update(updates)
    .eq('id', applicationId)
    .select()
    .single();

  if (error) {
    console.error('Error updating application content:', error);
    throw error;
  }

  return data as Application;
}
