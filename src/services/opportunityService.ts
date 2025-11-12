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

// Public opportunities for landing page (bypasses auth requirement)
export async function fetchPublicOpportunities(): Promise<Opportunity[]> {
  const { data, error } = await supabase
    .from('opportunities')
    .select('*')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(3);

  if (error) {
    console.error('Error fetching public opportunities:', error);
    // Return empty array instead of throwing to gracefully handle RLS issues
    return [];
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

// New function to fetch application analytics for a brand with real historical data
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

  // Calculate total applications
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

  // Get real historical view data from view_history table
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  
  const { data: viewHistory, error: historyError } = await supabase
    .from('view_history')
    .select('recorded_at, view_count, opportunity_id')
    .in('opportunity_id', opportunityIds)
    .gte('recorded_at', thirtyDaysAgo.toISOString())
    .order('recorded_at', { ascending: true });

  if (historyError) {
    console.error('Error fetching view history:', historyError);
    // Fallback to empty array if history fetch fails
  }

  // Process historical data into daily aggregations (absolute counts per day per campaign)
  const viewsOverTime: { date: string; views: number; campaignId?: string }[] = [];
  const dailyViews: { [date: string]: { [campaignId: string]: number } } = {};

  // Initialize the last 30 days with zero views
  for (let i = 0; i < 30; i++) {
    const date = new Date(thirtyDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
    const dateString = date.toISOString().split('T')[0];
    dailyViews[dateString] = {};
  }

  // Aggregate view history by date and campaign
  if (viewHistory && viewHistory.length > 0) {
    viewHistory.forEach(record => {
      const date = new Date(record.recorded_at).toISOString().split('T')[0];
      if (!dailyViews[date]) {
        dailyViews[date] = {};
      }
      
      // Track the highest view count for each campaign on each day
      const currentViews = dailyViews[date][record.opportunity_id] || 0;
      dailyViews[date][record.opportunity_id] = Math.max(currentViews, record.view_count);
    });
  }

  // Convert absolute per-day campaign totals to INCREMENTS to avoid double counting
  const sortedDates = Object.keys(dailyViews).sort();
  const prevByCampaign: Record<string, number> = {};
  const latestByCampaign: Record<string, number> = {};
  sortedDates.forEach(date => {
    const dayData = dailyViews[date];
    let totalDayIncrement = 0;
    Object.keys(dayData).forEach(campaignId => {
      const current = dayData[campaignId] || 0;
      const prev = prevByCampaign[campaignId] ?? 0;
      const inc = Math.max(0, current - prev);
      if (inc > 0) {
        // per-campaign incremental point
        viewsOverTime.push({ date, views: inc, campaignId });
      }
      totalDayIncrement += inc;
      prevByCampaign[campaignId] = Math.max(prev, current);
      latestByCampaign[campaignId] = current;
    });
    if (totalDayIncrement > 0) {
      // total incremental point for this day
      viewsOverTime.push({ date, views: totalDayIncrement });
    }
  });

  // Prefer total views derived from latest view_history per opportunity if available
  const totalViewsFromHistory = Object.values(latestByCampaign).reduce((s, v) => s + (v || 0), 0);
  const totalViewsFallback = (applications || []).reduce((sum, app) => sum + (app.view_count || 0), 0);
  const totalViews = totalViewsFromHistory > 0 ? totalViewsFromHistory : totalViewsFallback;

  return {
    totalViews,
    totalApplications,
    campaignPerformance,
    viewsOverTime
  };
}

export const fetchSocialMediaViews = async (url: string, platform: 'tiktok' | 'youtube') => {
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

// Batch track views using the edge function for real-time tracking
export const batchTrackViews = async (opportunityId?: string, applicationId?: string): Promise<{ success: boolean; updatedCount: number; errors: string[] }> => {
  try {
    const { data, error } = await supabase.functions.invoke('batch-track-views', {
      body: { opportunityId, applicationId }
    });
    
    if (error) {
      console.error('Error in batch tracking views:', error);
      return { 
        success: false, 
        updatedCount: 0, 
        errors: [error.message || 'Failed to track views'] 
      };
    }
    
    return {
      success: data.success || false,
      updatedCount: data.updatedCount || 0,
      errors: data.errors || []
    };
  } catch (error) {
    console.error('Error invoking batch-track-views function:', error);
    return { 
      success: false, 
      updatedCount: 0, 
      errors: [error instanceof Error ? error.message : 'Unknown error occurred'] 
    };
  }
};

// Track social media views for approved applications (legacy function, use batchTrackViews instead)
export const trackApplicationViews = async (applicationId?: string): Promise<{ success: boolean; updatedCount: number; errors: string[] }> => {
  return batchTrackViews(undefined, applicationId);
};

// Track views for all approved applications in a specific opportunity  
export const trackOpportunityApplicationViews = async (opportunityId: string): Promise<{ success: boolean; updatedCount: number; errors: string[] }> => {
  return batchTrackViews(opportunityId, undefined);
};

// Request payout for an application
export const requestPayout = async (applicationId: string, payoutMethod: 'bank' | 'mpesa'): Promise<{ success: boolean; payout?: any; error?: string }> => {
  try {
    const { data, error } = await supabase.functions.invoke('request-payout', {
      body: { applicationId, payoutMethod }
    });

    if (error) {
      console.error('Error requesting payout:', error);
      return { success: false, error: error.message || 'Failed to request payout' };
    }

    if (!data.success) {
      return { success: false, error: data.error || 'Failed to request payout' };
    }

    return { success: true, payout: data.payout };
  } catch (error) {
    console.error('Error invoking request-payout function:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error occurred' 
    };
  }
};

// Fetch creator payouts
export const fetchCreatorPayouts = async (creatorId: string) => {
  const { data, error } = await supabase
    .from('creator_payouts')
    .select(`
      *,
      applications!creator_payouts_application_id_fkey (
        id,
        content_url,
        view_count,
        earned_amount
      ),
      opportunities!creator_payouts_opportunity_id_fkey (
        title,
        brand
      )
    `)
    .eq('creator_id', creatorId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching creator payouts:', error);
    throw error;
  }

  return data;
};
