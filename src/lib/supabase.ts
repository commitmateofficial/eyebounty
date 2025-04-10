
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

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
