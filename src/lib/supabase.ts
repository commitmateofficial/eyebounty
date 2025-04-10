
import { createClient } from '@supabase/supabase-js';

// Set default values for local development or if environment variables aren't available
// In production, these will be replaced by the actual values from Supabase integration
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key';

// Create Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Types for our users
export type UserRole = 'brand' | 'creator';

export interface UserMetadata {
  role: UserRole;
  name?: string;
  company?: string;
  bio?: string;
}

// Helper functions
export async function getCurrentUser() {
  const { data } = await supabase.auth.getSession();
  return data.session?.user;
}

export async function getUserRole(): Promise<UserRole | null> {
  const { data } = await supabase.auth.getUser();
  return data.user?.user_metadata?.role as UserRole || null;
}
