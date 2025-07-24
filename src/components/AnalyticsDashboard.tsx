
import React, { useState, useEffect } from 'react';
import { fetchBrandAnalytics } from '@/services/opportunityService';
import { useAuth } from '@/context/AuthContext';
import { useRealtimeViewTracking } from '@/hooks/useRealtimeViewTracking';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { Calendar, ListChecks, Eye, Users, Activity } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const AnalyticsDashboard = () => {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<{
    totalViews: number;
    totalApplications: number;
    campaignPerformance: { id: string; title: string; views: number; applications: number }[];
    viewsOverTime: { date: string; views: number; campaignId?: string }[];
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [isRealTimeActive, setIsRealTimeActive] = useState(false);

  const loadAnalytics = async () => {
    if (!user) return;
    
    try {
      setIsLoading(true);
      const data = await fetchBrandAnalytics(user.id);
      setAnalytics(data);
      setLastUpdate(new Date());
      
      // Set the default selected campaign to the top performing one if any exist
      if (data.campaignPerformance.length > 0 && !selectedCampaignId) {
        setSelectedCampaignId(data.campaignPerformance[0].id);
      }
    } catch (err) {
      console.error('Error loading analytics:', err);
      setError('Failed to load analytics data. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  // Set up real-time view tracking
  const { isTracking } = useRealtimeViewTracking({
    intervalMs: 30000, // Track every 30 seconds
    onUpdate: (result) => {
      console.log('View tracking update:', result);
      setIsRealTimeActive(true);
      
      // Reload analytics data when views are updated
      if (result.success && result.updatedCount > 0) {
        loadAnalytics();
      }
      
      // Reset real-time indicator after a delay
      setTimeout(() => setIsRealTimeActive(false), 2000);
    }
  });

  useEffect(() => {
    loadAnalytics();
  }, [user]);

  const getFilteredTimeData = () => {
    if (!analytics) return [];
    
    if (!selectedCampaignId) {
      // Return total views data if no campaign selected
      return analytics.viewsOverTime.filter(item => !item.campaignId);
    }
    
    // Return data for the selected campaign
    return analytics.viewsOverTime.filter(item => 
      !item.campaignId || item.campaignId === selectedCampaignId
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 text-red-800 rounded-lg">
        <h3 className="font-semibold mb-2">Error</h3>
        <p>{error}</p>
      </div>
    );
  }

  if (!analytics) {
    return <div>No analytics data available.</div>;
  }

  return (
    <div className="space-y-6">
      {/* Real-time status indicator */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Activity className={`h-4 w-4 ${isTracking ? 'text-green-500' : 'text-gray-400'}`} />
            <span className="text-sm font-medium">Real-time Tracking</span>
            <Badge variant={isTracking ? 'default' : 'secondary'}>
              {isTracking ? 'Active' : 'Inactive'}
            </Badge>
          </div>
          {isRealTimeActive && (
            <Badge variant="outline" className="animate-pulse">
              Updating...
            </Badge>
          )}
        </div>
        {lastUpdate && (
          <span className="text-sm text-muted-foreground">
            Last updated: {lastUpdate.toLocaleTimeString()}
          </span>
        )}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Views</CardDescription>
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl">{analytics.totalViews.toLocaleString()}</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Applications</CardDescription>
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl">{analytics.totalApplications}</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Avg. Views per Campaign</CardDescription>
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl">
                {analytics.campaignPerformance.length > 0
                  ? Math.round(analytics.totalViews / analytics.campaignPerformance.length).toLocaleString()
                  : '0'}
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Avg. Applications per Campaign</CardDescription>
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl">
                {analytics.campaignPerformance.length > 0
                  ? Math.round(analytics.totalApplications / analytics.campaignPerformance.length)
                  : '0'}
              </CardTitle>
              <ListChecks className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
        </Card>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Views Over Time</CardTitle>
              
              <Select 
                value={selectedCampaignId || 'all'} 
                onValueChange={(value) => setSelectedCampaignId(value === 'all' ? null : value)}
              >
                <SelectTrigger className="w-[220px]">
                  <SelectValue placeholder="All Campaigns" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Campaigns</SelectItem>
                  {analytics.campaignPerformance.map((campaign) => (
                    <SelectItem key={campaign.id} value={campaign.id}>
                      {campaign.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={getFilteredTimeData()}
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="views" 
                    stroke="#3b82f6" 
                    activeDot={{ r: 8 }} 
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Campaign Performance</CardTitle>
            <CardDescription>Ranked by views</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] overflow-y-auto pr-2">
              <ul className="space-y-4">
                {analytics.campaignPerformance.map((campaign, index) => (
                  <li 
                    key={campaign.id} 
                    className={`p-3 rounded-lg ${
                      selectedCampaignId === campaign.id ? 'bg-primary/10' : 'bg-muted/50'
                    }`}
                    onClick={() => setSelectedCampaignId(campaign.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-medium">
                            {index + 1}
                          </span>
                          <h3 className="font-medium line-clamp-1">{campaign.title}</h3>
                        </div>
                        <div className="grid grid-cols-2 gap-2 mt-2 text-sm">
                          <div>
                            <p className="text-muted-foreground">Views</p>
                            <p className="font-medium">{campaign.views.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Applications</p>
                            <p className="font-medium">{campaign.applications}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
                
                {analytics.campaignPerformance.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No campaign data available
                  </div>
                )}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
