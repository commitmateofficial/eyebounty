
import { supabase } from '@/integrations/supabase/client';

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
