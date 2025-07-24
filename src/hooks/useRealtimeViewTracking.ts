import { useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { batchTrackViews } from '@/services/opportunityService';

interface UseRealtimeViewTrackingOptions {
  opportunityId?: string;
  applicationId?: string;
  intervalMs?: number;
  onUpdate?: (result: { success: boolean; updatedCount: number; errors: string[] }) => void;
}

export const useRealtimeViewTracking = ({
  opportunityId,
  applicationId,
  intervalMs = 30000, // Default 30 seconds
  onUpdate
}: UseRealtimeViewTrackingOptions = {}) => {
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isTrackingRef = useRef(false);

  const startTracking = () => {
    if (isTrackingRef.current) return;
    
    isTrackingRef.current = true;
    
    // Initial track
    trackViews();
    
    // Set up interval for continuous tracking
    intervalRef.current = setInterval(() => {
      trackViews();
    }, intervalMs);
  };

  const stopTracking = () => {
    isTrackingRef.current = false;
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const trackViews = async () => {
    try {
      const result = await batchTrackViews(opportunityId, applicationId);
      onUpdate?.(result);
    } catch (error) {
      console.error('Error in real-time view tracking:', error);
      onUpdate?.({
        success: false,
        updatedCount: 0,
        errors: [error instanceof Error ? error.message : 'Unknown error']
      });
    }
  };

  useEffect(() => {
    // Set up real-time subscription for view history changes
    const channel = supabase
      .channel('view-history-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'view_history'
        },
        (payload) => {
          console.log('New view history record:', payload);
          // Trigger an additional update when new view data is inserted
          trackViews();
        }
      )
      .subscribe();

    // Start tracking on mount
    startTracking();

    return () => {
      // Cleanup
      stopTracking();
      supabase.removeChannel(channel);
    };
  }, [opportunityId, applicationId, intervalMs]);

  return {
    startTracking,
    stopTracking,
    isTracking: isTrackingRef.current,
    trackViewsNow: trackViews
  };
};