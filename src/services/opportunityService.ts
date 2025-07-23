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

// New function to fetch application analytics for a brand
export async function fetchBrandAnalytics(brandId: string): Promise<{ 
  totalViews: number;
  totalApplications: number;
  campaignPerformance: { id: string; title: string; views: number; applications: number }[];
  viewsOverTime: { date: string; views: number; campaignId?: string }[];
}> {
  // First get all opportunities for this brand
  const { data: opportunities, error: oppError } = await supabase
    .from('opportunities')
    .select('id, title')
    .eq('brand_id', brandId);

  if (oppError) {
    console.error('Error fetching brand opportunities for analytics:', oppError);
    throw oppError;
  }

  if (!opportunities || opportunities.length === 0) {
    return {
      totalViews: 0,
      totalApplications: 0,
      campaignPerformance: [],
      viewsOverTime: []
    };
  }

  const opportunityIds = opportunities.map(opp => opp.id);

  // Get all applications for these opportunities
  const { data: applications, error: appError } = await supabase
    .from('applications')
    .select('*')
    .in('opportunity_id', opportunityIds);

  if (appError) {
    console.error('Error fetching applications for analytics:', appError);
    throw appError;
  }

  // Calculate total views and applications
  const totalViews = (applications || []).reduce((sum, app) => sum + (app.view_count || 0), 0);
  const totalApplications = (applications || []).length;

  // Calculate performance by campaign
  const campaignPerformance = opportunities.map(opp => {
    const campaignApps = (applications || []).filter(app => app.opportunity_id === opp.id);
    const views = campaignApps.reduce((sum, app) => sum + (app.view_count || 0), 0);
    
    return {
      id: opp.id,
      title: opp.title,
      views,
      applications: campaignApps.length
    };
  }).sort((a, b) => b.views - a.views); // Sort by views descending

  // Generate views over time (last 30 days)
  const viewsOverTime: { date: string; views: number; campaignId?: string }[] = [];
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  // Generate fake data points for the chart
  for (let i = 0; i < 30; i++) {
    const date = new Date(thirtyDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
    const dateString = date.toISOString().split('T')[0];
    
    // Add a total views entry for this date
    viewsOverTime.push({
      date: dateString,
      views: Math.floor(Math.random() * 1000) // Random data for demonstration
    });
    
    // Add some campaign-specific entries
    if (opportunityIds.length > 0 && i % 3 === 0) {
      const randomCampaignIndex = Math.floor(Math.random() * opportunityIds.length);
      viewsOverTime.push({
        date: dateString,
        views: Math.floor(Math.random() * 500),
        campaignId: opportunityIds[randomCampaignIndex]
      });
    }
  }

  return {
    totalViews,
    totalApplications,
    campaignPerformance,
    viewsOverTime
  };
}

export const fetchSocialMediaViews = async (url: string, platform: 'instagram' | 'tiktok') => {
  try {
    const { data, error } = await supabase.functions.invoke('social-media-views', {
      body: { url, platform }
    });
    
    if (error) {
      console.error('Error fetching social media views:', error);
      return 0;
    }
    
    return data.views || 0;
  } catch (error) {
    console.error('Error invoking social-media-views function:', error);
    return 0;
  }
};

export const updateApplicationViewCount = async (applicationId: string, viewCount: number) => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .update({ view_count: viewCount })
      .eq('id', applicationId)
      .select();
      
    if (error) {
      console.error('Error updating application view count:', error);
      throw error;
    }
    
    return data[0];
  } catch (error) {
    console.error('Error updating application view count:', error);
    throw error;
  }
};

// Campaign funding functions
export const initiateCampaignFunding = async (
  opportunityId: string, 
  amount: number, 
  email: string
): Promise<{ success: boolean; payment_url?: string; reference?: string; error?: string }> => {
  try {
    const { data, error } = await supabase.functions.invoke('fund-campaign', {
      body: { opportunityId, amount, email }
    });
    
    if (error) {
      console.error('Error initiating campaign funding:', error);
      return { success: false, error: error.message };
    }
    
    return data;
  } catch (error) {
    console.error('Error invoking fund-campaign function:', error);
    return { success: false, error: 'Failed to initiate payment' };
  }
};

export const verifyPayment = async (reference: string) => {
  try {
    const { data, error } = await supabase.functions.invoke('verify-payment', {
      body: { reference }
    });
    
    if (error) {
      console.error('Error verifying payment:', error);
      throw error;
    }
    
    return data;
  } catch (error) {
    console.error('Error invoking verify-payment function:', error);
    throw error;
  }
};

export const processCreatorPayout = async (payoutId: string) => {
  try {
    const { data, error } = await supabase.functions.invoke('process-creator-payout', {
      body: { payoutId }
    });
    
    if (error) {
      console.error('Error processing creator payout:', error);
      throw error;
    }
    
    return data;
  } catch (error) {
    console.error('Error invoking process-creator-payout function:', error);
    throw error;
  }
};

// Fetch creator payouts
export const fetchCreatorPayouts = async (creatorId: string) => {
  try {
    const { data, error } = await supabase
      .from('creator_payouts')
      .select(`
        *,
        opportunities (title, brand)
      `)
      .eq('creator_id', creatorId)
      .order('created_at', { ascending: false });
      
    if (error) {
      console.error('Error fetching creator payouts:', error);
      throw error;
    }
    
    return data || [];
  } catch (error) {
    console.error('Error fetching creator payouts:', error);
    throw error;
  }
};

// Fetch campaign fundings for a brand
export const fetchCampaignFundings = async (brandId: string) => {
  try {
    const { data, error } = await supabase
      .from('campaign_fundings')
      .select(`
        *,
        opportunities (title)
      `)
      .eq('brand_id', brandId)
      .order('created_at', { ascending: false });
      
    if (error) {
      console.error('Error fetching campaign fundings:', error);
      throw error;
    }
    
    return data || [];
  } catch (error) {
    console.error('Error fetching campaign fundings:', error);
    throw error;
  }
};

// Track social media views for approved applications
export const trackApplicationViews = async (applicationId?: string): Promise<{ success: boolean; updatedCount: number; errors: string[] }> => {
  try {
    let query = supabase
      .from('applications')
      .select('id, social_media_link, platform, view_count')
      .eq('status', 'approved')
      .not('social_media_link', 'is', null);

    // If specific application ID is provided, only track that one
    if (applicationId) {
      query = query.eq('id', applicationId);
    }

    const { data: applications, error } = await query;
    
    if (error) {
      console.error('Error fetching approved applications:', error);
      throw error;
    }

    if (!applications || applications.length === 0) {
      return { success: true, updatedCount: 0, errors: [] };
    }

    const results = [];
    const errors: string[] = [];

    // Process applications in batches to avoid overwhelming the API
    for (const app of applications) {
      try {
        const platform = app.platform === 'youtube' ? 'tiktok' : app.platform; // Map youtube to tiktok for now
        const supportedPlatforms = ['tiktok', 'instagram'];
        
        if (!supportedPlatforms.includes(platform)) {
          continue; // Skip unsupported platforms
        }

        const viewCount = await fetchSocialMediaViews(app.social_media_link, platform as 'tiktok' | 'instagram');
        
        if (viewCount > 0 && viewCount !== app.view_count) {
          await updateApplicationViewCount(app.id, viewCount);
          results.push({ id: app.id, oldViews: app.view_count, newViews: viewCount });
        }
      } catch (error) {
        console.error(`Error tracking views for application ${app.id}:`, error);
        errors.push(`Failed to update views for application ${app.id}: ${error}`);
      }
    }

    return { 
      success: true, 
      updatedCount: results.length, 
      errors 
    };
  } catch (error) {
    console.error('Error in trackApplicationViews:', error);
    return { 
      success: false, 
      updatedCount: 0, 
      errors: [error instanceof Error ? error.message : 'Unknown error occurred'] 
    };
  }
};

// Track views for all approved applications in a specific opportunity
export const trackOpportunityApplicationViews = async (opportunityId: string): Promise<{ success: boolean; updatedCount: number; errors: string[] }> => {
  try {
    const { data: applications, error } = await supabase
      .from('applications')
      .select('id, social_media_link, platform, view_count')
      .eq('opportunity_id', opportunityId)
      .eq('status', 'approved')
      .not('social_media_link', 'is', null);
    
    if (error) {
      console.error('Error fetching opportunity applications:', error);
      throw error;
    }

    if (!applications || applications.length === 0) {
      return { success: true, updatedCount: 0, errors: [] };
    }

    const results = [];
    const errors: string[] = [];

    for (const app of applications) {
      try {
        const platform = app.platform === 'youtube' ? 'tiktok' : app.platform;
        const supportedPlatforms = ['tiktok', 'instagram'];
        
        if (!supportedPlatforms.includes(platform)) {
          continue;
        }

        const viewCount = await fetchSocialMediaViews(app.social_media_link, platform as 'tiktok' | 'instagram');
        
        if (viewCount > 0 && viewCount !== app.view_count) {
          await updateApplicationViewCount(app.id, viewCount);
          results.push({ id: app.id, oldViews: app.view_count, newViews: viewCount });
        }
      } catch (error) {
        console.error(`Error tracking views for application ${app.id}:`, error);
        errors.push(`Failed to update views for application ${app.id}: ${error}`);
      }
    }

    return { 
      success: true, 
      updatedCount: results.length, 
      errors 
    };
  } catch (error) {
    console.error('Error in trackOpportunityApplicationViews:', error);
    return { 
      success: false, 
      updatedCount: 0, 
      errors: [error instanceof Error ? error.message : 'Unknown error occurred'] 
    };
  }
};

// Batch track views using the edge function (more efficient for large datasets)
export const batchTrackViews = async (options?: { opportunityId?: string; applicationId?: string }) => {
  try {
    const { data, error } = await supabase.functions.invoke('batch-track-views', {
      body: options || {}
    });
    
    if (error) {
      console.error('Error in batch view tracking:', error);
      throw error;
    }
    
    return data;
  } catch (error) {
    console.error('Error invoking batch-track-views function:', error);
    throw error;
  }
};
