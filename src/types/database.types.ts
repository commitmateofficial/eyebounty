
export interface Opportunity {
  id: string;
  title: string;
  brand: string;
  brand_id: string;
  description: string;
  requirements: string;
  payment_rate: number;
  total_budget: number;
  cap_per_creator: number;
  tags: string[];
  created_at: string;
  sample_video_url?: string;
  product_images?: string[];
  status: 'active' | 'closed' | 'draft' | 'ended';
  current_budget?: number;
  total_funded?: number;
  total_paid_out?: number;
  creators_worked_with?: number;
  total_views_generated?: number;
}

export interface Application {
  id: string;
  opportunity_id: string;
  creator_id: string;
  creator_name: string;
  content_url: string;
  platform: 'tiktok' | 'instagram' | 'youtube' | 'other';
  status: 'pending' | 'approved' | 'rejected';
  view_count: number;
  earned_amount: number;
  applied_at: string;
  reviewed_at?: string;
  notes?: string;
  social_media_link?: string;
}
