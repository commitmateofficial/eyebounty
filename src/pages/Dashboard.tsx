
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchBrandOpportunities, fetchApplicationsByCreator, fetchOpportunities, fetchOpportunityById, fetchApplicationsByOpportunity, batchTrackViews, fetchBrandAnalytics } from '@/services/opportunityService';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SimpleVideoPlayer from '@/components/OpportunityDetail/SimpleVideoPlayer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Plus, BarChart3, Briefcase, FileText, CheckCircle, Clock, XCircle } from 'lucide-react';
import OpportunityCard from '@/components/OpportunityCard';
import AnalyticsDashboard from '@/components/AnalyticsDashboard';
import CreatorEarnings from '@/components/CreatorEarnings';
import { Application, Opportunity } from '@/types/database.types';
import { formatCurrency } from '@/lib/utils';

const Dashboard = () => {
  const { user, userRole } = useAuth();
  const [activeTab, setActiveTab] = useState('opportunities');
  const { toast } = useToast();

  const userId = user?.id as string;

  // Fetch opportunities data for brands
  const { data: opportunities, isLoading, error } = useQuery({
    queryKey: ['brandOpportunities', userId],
    queryFn: () => fetchBrandOpportunities(userId),
    enabled: !!userId && userRole === 'brand',
  });

  // Fetch analytics for brand summary KPIs
  const { data: brandAnalytics } = useQuery({
    queryKey: ['brandAnalyticsSummary', userId],
    queryFn: () => fetchBrandAnalytics(userId),
    enabled: !!userId && userRole === 'brand',
  });

  // Fetch all opportunities for creators to browse
  const { data: allOpportunities, isLoading: isLoadingAllOpportunities } = useQuery({
    queryKey: ['allOpportunities'],
    queryFn: fetchOpportunities,
    enabled: !!userId && userRole === 'creator',
  });

  // Fetch applications data for creators with opportunity details
  const { data: creatorApplications } = useQuery({
    queryKey: ['creatorApplications', userId],
    queryFn: async () => {
      const apps = await fetchApplicationsByCreator(userId);
      // Fetch opportunity details for each application
      const appsWithOpportunities = await Promise.all(
        apps.map(async (app) => {
          try {
            const opportunity = await fetchOpportunityById(app.opportunity_id);
            return { ...app, opportunity };
          } catch (error) {
            console.error(`Error fetching opportunity ${app.opportunity_id}:`, error);
            return { ...app, opportunity: null };
          }
        })
      );
      return appsWithOpportunities;
    },
    enabled: !!userId && userRole === 'creator',
  });

  // Fetch all applications for the brand
  const { data: brandApplications, isLoading: isLoadingApplications } = useQuery({
    queryKey: ['brandApplications', userId],
    queryFn: async () => {
      if (!opportunities) return [];
      
      // Fetch applications for each opportunity
      const applicationsPromises = opportunities.map(async (opp) => {
        const appData = await fetchApplicationsByOpportunity(opp.id);
        return {
          opportunityId: opp.id,
          opportunityTitle: opp.title,
          applications: appData || []
        };
      });
      
      return Promise.all(applicationsPromises);
    },
    enabled: !!userId && userRole === 'brand' && !!opportunities,
  });

  // Track views for approved applications when applications tab is active
  React.useEffect(() => {
    if (activeTab === 'applications' && brandApplications && userRole === 'brand') {
      const trackViews = async () => {
        try {
          await batchTrackViews();
          toast({
            title: "View tracking updated",
            description: "Social media view counts have been refreshed for approved applications."
          });
        } catch (error) {
          console.error('Error tracking views:', error);
        }
      };
      
      trackViews();
    }
  }, [activeTab, brandApplications, userRole, toast]);

  // State for brand applications sub-tab
  const [applicationsSubTab, setApplicationsSubTab] = useState<'pending' | 'approved'>('pending');
  
  // State for creator applications sub-tab
  const [creatorAppsSubTab, setCreatorAppsSubTab] = useState<'pending' | 'approved'>('pending');
  
  // State for brand campaigns tab
  const [campaignsTab, setCampaignsTab] = useState<'all' | 'no-applications'>('all');
  // Brand search states
  const [brandSearchCampaigns, setBrandSearchCampaigns] = useState('');
  const [brandSearchApplications, setBrandSearchApplications] = useState('');
  // Creator search states
  const [creatorSearchOpportunities, setCreatorSearchOpportunities] = useState('');
  const [creatorSearchApplications, setCreatorSearchApplications] = useState('');

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-grow flex items-center justify-center">
          <Card className="max-w-md w-full">
            <CardHeader>
              <CardTitle>Not Authorized</CardTitle>
              <CardDescription>
                Please log in to access the dashboard.
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <Link to="/login" className="w-full">
                <Button className="w-full">Log In</Button>
              </Link>
            </CardFooter>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  const renderBrandDashboard = () => {
    // Compute summary KPIs
    const totalViews = brandAnalytics?.totalViews || 0;
    const allApps = (brandApplications || []).flatMap(c => c.applications);
    const totalSpent = allApps.reduce((sum, a) => sum + (a.earned_amount || 0), 0);
    const cpcv = totalViews > 0 ? totalSpent / (totalViews / 1000) : 0;
    const spentByOpp: Record<string, number> = {};
    allApps.forEach(a => {
      spentByOpp[a.opportunity_id] = (spentByOpp[a.opportunity_id] || 0) + (a.earned_amount || 0);
    });
    const budgetLeft = (opportunities || []).reduce((sum, o) => {
      const funded = (o.total_funded || 0);
      const spent = spentByOpp[o.id] || 0;
      const left = Math.max(0, funded - spent);
      return sum + left;
    }, 0);
    // 7d delta using viewsOverTime
    const now = new Date();
    const dayMs = 24 * 60 * 60 * 1000;
    const vData = (brandAnalytics?.viewsOverTime || []).filter(p => !p.campaignId);
    const inRange = (d: Date, start: number, end: number) => d.getTime() >= start && d.getTime() < end;
    const sumViews = (startOffsetDays: number, lenDays: number) => {
      const end = now.getTime() - startOffsetDays * dayMs;
      const start = end - lenDays * dayMs;
      return vData.filter(x => inRange(new Date(x.date), start, end)).reduce((s, x) => s + x.views, 0);
    };
    const views7 = sumViews(0, 7);
    const prev7 = sumViews(7, 7);
    const delta7pct = prev7 > 0 ? ((views7 - prev7) / prev7) * 100 : 0;
    return (
      <div className="container mx-auto max-w-7xl py-8 px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Budget Left</CardDescription>
              <CardTitle className="text-2xl">{formatCurrency(budgetLeft)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Views</CardDescription>
              <CardTitle className="text-2xl">{totalViews.toLocaleString()}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>CPCV ($/1k)</CardDescription>
              <CardTitle className="text-2xl">{cpcv.toFixed(2)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Views (7d)</CardDescription>
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl">{views7.toLocaleString()}</CardTitle>
                <span className={`text-sm ${delta7pct >= 0 ? 'text-green-600' : 'text-red-600'}`}>{delta7pct >= 0 ? '+' : ''}{delta7pct.toFixed(0)}%</span>
              </div>
            </CardHeader>
          </Card>
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold">Brand Dashboard</h1>
            <p className="text-gray-600 mt-1">
              Manage your creator marketing campaigns
            </p>
          </div>
          <div className="flex gap-2">
            <Link to="/opportunities">
              <Button variant="outline">Browse All Opportunities</Button>
            </Link>
            <Link to="/create-opportunity">
              <Button>
                <Plus className="mr-2 h-4 w-4" /> Create New Campaign
              </Button>
            </Link>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full md:w-auto md:inline-grid grid-cols-2 md:grid-cols-3">
            <TabsTrigger value="opportunities" className="flex items-center gap-2">
              <Briefcase className="h-4 w-4" />
              <span className="hidden md:inline">My Campaigns</span>
              <span className="md:hidden">Campaigns</span>
            </TabsTrigger>
            <TabsTrigger value="applications" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              <span className="hidden md:inline">Applications</span>
              <span className="md:hidden">Apps</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              <span className="hidden md:inline">Analytics</span>
              <span className="md:hidden">Stats</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="opportunities" className="space-y-6">
            <h2 className="text-2xl font-semibold">My Campaigns</h2>
            <div className="max-w-md"><Input placeholder="Search campaigns" value={brandSearchCampaigns} onChange={(e) => setBrandSearchCampaigns(e.target.value)} /></div>
            
            <Tabs value={campaignsTab} onValueChange={(v) => setCampaignsTab(v as 'all' | 'no-applications')} className="space-y-4">
              <TabsList>
                <TabsTrigger value="all">All Campaigns</TabsTrigger>
                <TabsTrigger value="no-applications">No Applications Yet</TabsTrigger>
              </TabsList>
              
              <TabsContent value="all" className="space-y-6">
            
            {isLoading ? (
              <div className="flex justify-center p-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              </div>
            ) : error ? (
              <Card>
                <CardContent className="p-6">
                  <p className="text-red-500">Error loading campaigns. Please try again later.</p>
                </CardContent>
              </Card>
            ) : opportunities && opportunities.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {opportunities
                  .filter(opp => {
                    const q = brandSearchCampaigns.toLowerCase();
                    return !q || opp.title.toLowerCase().includes(q) || (opp.status || '').toLowerCase().includes(q);
                  })
                  .map((opp) => (
                  <OpportunityCard key={opp.id} {...opp} />
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-6 text-center">
                  <p className="text-gray-500 mb-4">You don't have any campaigns yet</p>
                  <Link to="/create-opportunity">
                    <Button>
                      <Plus className="mr-2 h-4 w-4" /> Create Your First Campaign
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )}
              </TabsContent>
              
              <TabsContent value="no-applications" className="space-y-6">
                {isLoading ? (
                  <div className="flex justify-center p-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                  </div>
                ) : (() => {
                  let campaignsWithoutApps = opportunities?.filter(opp => {
                    const campaignApps = brandApplications?.find(ba => ba.opportunityId === opp.id);
                    return !campaignApps || campaignApps.applications.length === 0;
                  }) || [];
                  if (brandSearchCampaigns) {
                    const q = brandSearchCampaigns.toLowerCase();
                    campaignsWithoutApps = campaignsWithoutApps.filter(opp => opp.title.toLowerCase().includes(q) || (opp.status || '').toLowerCase().includes(q));
                  }
                  
                  return campaignsWithoutApps.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {campaignsWithoutApps.map((opp) => (
                        <OpportunityCard key={opp.id} {...opp} />
                      ))}
                    </div>
                  ) : (
                    <Card>
                      <CardContent className="p-6 text-center">
                        <p className="text-gray-500">All your campaigns have received applications!</p>
                      </CardContent>
                    </Card>
                  );
                })()}
              </TabsContent>
            </Tabs>
          </TabsContent>

          <TabsContent value="applications" className="space-y-6">
            <h2 className="text-2xl font-semibold">Applications</h2>
            <div className="max-w-md"><Input placeholder="Search applications (campaign, creator, status)" value={brandSearchApplications} onChange={(e) => setBrandSearchApplications(e.target.value)} /></div>
            
            {isLoadingApplications ? (
              <div className="flex justify-center p-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              </div>
            ) : !brandApplications || brandApplications.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center">
                  <p className="text-gray-500 mb-4">No applications yet for your campaigns.</p>
                </CardContent>
              </Card>
            ) : (
              <Tabs value={applicationsSubTab} onValueChange={(v) => setApplicationsSubTab(v as 'pending' | 'approved')} className="space-y-4">
                <TabsList>
                  <TabsTrigger value="pending" className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Pending
                  </TabsTrigger>
                  <TabsTrigger value="approved" className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Approved
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="pending" className="space-y-8">
                  {brandApplications
                    .map(campaignApps => ({
                      ...campaignApps,
                      applications: campaignApps.applications.filter(app => {
                        const q = brandSearchApplications.toLowerCase();
                        const creator = (app.creator_name || '').toLowerCase();
                        const status = (app.status || '').toLowerCase();
                        return (!q || creator.includes(q) || status.includes(q)) && app.status === 'pending';
                      })
                    }))
                    .map(campaignApps => ({
                      ...campaignApps,
                      applications: campaignApps.applications
                        .sort((a, b) => new Date(b.applied_at).getTime() - new Date(a.applied_at).getTime())
                    }))
                    .filter(campaignApps => campaignApps.applications.length > 0)
                    .sort((a, b) => {
                      const aLatest = new Date(a.applications[0].applied_at).getTime();
                      const bLatest = new Date(b.applications[0].applied_at).getTime();
                      return bLatest - aLatest;
                    })
                    .map((campaignApps) => (
                    <Card key={campaignApps.opportunityId}>
                      <CardHeader>
                        <CardTitle>{campaignApps.opportunityTitle}</CardTitle>
                        <div className="flex items-center gap-1 text-blue-600 text-sm">
                          <Clock className="h-4 w-4" />
                          <span>{campaignApps.applications.length} pending application{campaignApps.applications.length !== 1 ? 's' : ''}</span>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                          {campaignApps.applications.map((app) => (
                            <div key={app.id} className="border rounded-lg p-4 space-y-4">
                              <div className="flex justify-between mb-2">
                                <h4 className="font-medium">{app.creator_name}</h4>
                                {app.status === 'pending' && (
                                  <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">Pending</span>
                                )}
                                {app.status === 'approved' && (
                                  <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">Approved</span>
                                )}
                                {app.status === 'rejected' && (
                                  <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">Rejected</span>
                                )}
                              </div>
                              
                              {app.content_url && (
                                <div className="flex justify-center">
                                  <SimpleVideoPlayer 
                                    src={app.content_url} 
                                    className="rounded-lg shadow-lg"
                                  />
                                </div>
                              )}
                              
                               <div className="text-sm text-gray-600 space-y-1">
                                 <div>Platform: {app.platform}</div>
                                 <div>Applied on {new Date(app.applied_at).toLocaleDateString()}</div>
                                 {app.view_count > 0 && (
                                   <div className="text-primary font-medium">
                                     Views: {app.view_count.toLocaleString()}
                                   </div>
                                 )}
                                 {app.status === 'approved' && app.earned_amount > 0 && (
                                   <div className="text-green-600 font-medium">
                                     Earned: {formatCurrency(app.earned_amount)}
                                   </div>
                                 )}
                                 {app.social_media_link && (
                                   <div>
                                     <a href={app.social_media_link} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline">
                                       View Original Post
                                     </a>
                                   </div>
                                 )}
                               </div>
                              
                              <div className="mt-3">
                                <Link to={`/opportunities/${campaignApps.opportunityId}`}>
                                  <Button size="sm" className="w-full">View Campaign Details</Button>
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                      <CardFooter>
                        <Link to={`/opportunities/${campaignApps.opportunityId}`} className="text-brand-600 hover:underline text-sm">
                          View all details and manage applications
                        </Link>
                      </CardFooter>
                    </Card>
                  ))}
                  {brandApplications.every(c => c.applications.filter(a => a.status === 'pending').length === 0) && (
                    <Card>
                      <CardContent className="p-6 text-center">
                        <p className="text-gray-500">No pending applications.</p>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="approved" className="space-y-8">
                  {brandApplications
                    .map(campaignApps => ({
                      ...campaignApps,
                      applications: campaignApps.applications.filter(app => {
                        const q = brandSearchApplications.toLowerCase();
                        const creator = (app.creator_name || '').toLowerCase();
                        const status = (app.status || '').toLowerCase();
                        return (!q || creator.includes(q) || status.includes(q)) && app.status === 'approved';
                      })
                    }))
                    .map(campaignApps => ({
                      ...campaignApps,
                      applications: campaignApps.applications
                        .sort((a, b) => new Date(b.applied_at).getTime() - new Date(a.applied_at).getTime())
                    }))
                    .filter(campaignApps => campaignApps.applications.length > 0)
                    .map((campaignApps) => (
                    <Card key={campaignApps.opportunityId}>
                      <CardHeader>
                        <CardTitle>{campaignApps.opportunityTitle}</CardTitle>
                        <div className="flex items-center gap-1 text-green-600 text-sm">
                          <CheckCircle className="h-4 w-4" />
                          <span>{campaignApps.applications.length} approved application{campaignApps.applications.length !== 1 ? 's' : ''}</span>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                          {campaignApps.applications.map((app) => (
                            <div key={app.id} className="border rounded-lg p-4 space-y-4">
                              <div className="flex justify-between mb-2">
                                <h4 className="font-medium">{app.creator_name}</h4>
                                <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">Approved</span>
                              </div>
                              
                              {app.content_url && (
                                <div className="flex justify-center">
                                  <SimpleVideoPlayer 
                                    src={app.content_url} 
                                    className="rounded-lg shadow-lg"
                                  />
                                </div>
                              )}
                              
                               <div className="text-sm text-gray-600 space-y-1">
                                 <div>Platform: {app.platform}</div>
                                 <div>Applied on {new Date(app.applied_at).toLocaleDateString()}</div>
                                 {app.view_count > 0 && (
                                   <div className="text-primary font-medium">
                                     Views: {app.view_count.toLocaleString()}
                                   </div>
                                 )}
                                 {app.earned_amount > 0 && (
                                   <div className="text-green-600 font-medium">
                                     Earned: {formatCurrency(app.earned_amount)}
                                   </div>
                                 )}
                                 {app.social_media_link && (
                                   <div>
                                     <a href={app.social_media_link} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline">
                                       View Original Post
                                     </a>
                                   </div>
                                 )}
                               </div>
                              
                              <div className="mt-3">
                                <Link to={`/opportunities/${campaignApps.opportunityId}`}>
                                  <Button size="sm" className="w-full">View Campaign Details</Button>
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                      <CardFooter>
                        <Link to={`/opportunities/${campaignApps.opportunityId}`} className="text-brand-600 hover:underline text-sm">
                          View all details and manage applications
                        </Link>
                      </CardFooter>
                    </Card>
                  ))}
                  {brandApplications.every(c => c.applications.filter(a => a.status === 'approved').length === 0) && (
                    <Card>
                      <CardContent className="p-6 text-center">
                        <p className="text-gray-500">No approved applications yet.</p>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>
              </Tabs>
            )}
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <h2 className="text-2xl font-semibold">Campaign Analytics</h2>
            <AnalyticsDashboard />
          </TabsContent>
        </Tabs>
      </div>
    );
  };

  const renderCreatorDashboard = () => {
    return (
      <div className="container mx-auto max-w-7xl py-8 px-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold">Creator Dashboard</h1>
            <p className="text-gray-600 mt-1">
              Find and manage your brand collaborations
            </p>
          </div>
          <Link to="/opportunities">
            <Button>Browse All Opportunities</Button>
          </Link>
        </div>

        <Tabs defaultValue="earnings" className="space-y-6">
          <TabsList className="grid w-full md:w-auto md:inline-grid grid-cols-3">
            <TabsTrigger value="earnings">Earnings</TabsTrigger>
            <TabsTrigger value="opportunities">Opportunities</TabsTrigger>
            <TabsTrigger value="myApplications">My Applications</TabsTrigger>
          </TabsList>

          <TabsContent value="earnings">
            <CreatorEarnings creatorId={userId} applications={creatorApplications || []} />
          </TabsContent>

          <TabsContent value="opportunities" className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-semibold">Available Opportunities</h3>
              <Link to="/opportunities">
                <Button variant="outline">View All Opportunities</Button>
              </Link>
            </div>
            <div className="max-w-md"><Input placeholder="Search opportunities" value={creatorSearchOpportunities} onChange={(e) => setCreatorSearchOpportunities(e.target.value)} /></div>
            {isLoadingAllOpportunities ? (
              <div className="flex justify-center p-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              </div>
            ) : (() => {
              // Filter out opportunities the creator has already applied to
              const appliedOpportunityIds = new Set(creatorApplications?.map(app => app.opportunity_id) || []);
              const availableOpportunities = (allOpportunities?.filter(opp => !appliedOpportunityIds.has(opp.id)) || [])
                .filter(opp => {
                  const q = creatorSearchOpportunities.toLowerCase();
                  return !q || opp.title.toLowerCase().includes(q) || (opp.status || '').toLowerCase().includes(q);
                });
              
              return availableOpportunities.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {availableOpportunities.map((opp) => (
                    <OpportunityCard key={opp.id} {...opp} />
                  ))}
                </div>
              ) : (
              <Card>
                <CardContent className="p-6 text-center">
                  <p className="text-gray-500 mb-4">No opportunities available at the moment.</p>
                </CardContent>
              </Card>
              );
            })()}
          </TabsContent>

          <TabsContent value="myApplications">
            <div className="space-y-4">
              <h3 className="text-xl font-semibold mb-4">My Applications</h3>
              <div className="max-w-md"><Input placeholder="Search my applications (campaign, status, platform)" value={creatorSearchApplications} onChange={(e) => setCreatorSearchApplications(e.target.value)} /></div>
              
              {!creatorApplications || creatorApplications.length === 0 ? (
                <Card>
                  <CardContent className="p-6 text-center">
                    <p className="text-gray-500 mb-4">You haven't applied to any opportunities yet.</p>
                    <Link to="/opportunities">
                      <Button>Browse Opportunities</Button>
                    </Link>
                  </CardContent>
                </Card>
              ) : (
                <Tabs value={creatorAppsSubTab} onValueChange={(v) => setCreatorAppsSubTab(v as 'pending' | 'approved')} className="space-y-4">
                  <TabsList>
                    <TabsTrigger value="pending" className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Pending
                    </TabsTrigger>
                    <TabsTrigger value="approved" className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Approved
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="pending" className="space-y-4">
                    {(() => {
                      const pendingApps = creatorApplications
                        .filter((app: any) => app.status === 'pending')
                        .filter((app: any) => {
                          const q = creatorSearchApplications.toLowerCase();
                          const title = (app.opportunity?.title || '').toLowerCase();
                          const status = (app.status || '').toLowerCase();
                          const platform = (app.platform || '').toLowerCase();
                          return !q || title.includes(q) || status.includes(q) || platform.includes(q);
                        });
                      return pendingApps.length > 0 ? (
                        <div className="grid grid-cols-1 gap-4">
                          {pendingApps.map((application: any) => (
                            <ApplicationCard 
                              key={application.id} 
                              application={application}
                              opportunityTitle={application.opportunity?.title || 'Campaign'}
                            />
                          ))}
                        </div>
                      ) : (
                        <Card>
                          <CardContent className="p-6 text-center">
                            <p className="text-gray-500">No pending applications.</p>
                          </CardContent>
                        </Card>
                      );
                    })()}
                  </TabsContent>
                  
                  <TabsContent value="approved" className="space-y-4">
                    {(() => {
                      const approvedApps = creatorApplications
                        .filter((app: any) => app.status === 'approved')
                        .filter((app: any) => {
                          const q = creatorSearchApplications.toLowerCase();
                          const title = (app.opportunity?.title || '').toLowerCase();
                          const status = (app.status || '').toLowerCase();
                          const platform = (app.platform || '').toLowerCase();
                          return !q || title.includes(q) || status.includes(q) || platform.includes(q);
                        });
                      return approvedApps.length > 0 ? (
                        <div className="grid grid-cols-1 gap-4">
                          {approvedApps.map((application: any) => (
                            <ApplicationCard 
                              key={application.id} 
                              application={application}
                              opportunityTitle={application.opportunity?.title || 'Campaign'}
                            />
                          ))}
                        </div>
                      ) : (
                        <Card>
                          <CardContent className="p-6 text-center">
                            <p className="text-gray-500">No approved applications yet.</p>
                          </CardContent>
                        </Card>
                      );
                    })()}
                  </TabsContent>
                </Tabs>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow bg-gray-50">
        {userRole === 'brand' ? renderBrandDashboard() : renderCreatorDashboard()}
      </main>
      <Footer />
    </div>
  );
};

// Application Card component
const ApplicationCard = ({ 
  application, 
  opportunityTitle 
}: { 
  application: Application; 
  opportunityTitle?: string;
}) => {
  const displayTitle = opportunityTitle || 'Campaign';

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">Approved</span>;
      case 'rejected':
        return <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">Rejected</span>;
      default:
        return <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">Pending</span>;
    }
  };
  
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-center">
          <CardTitle className="text-lg">{displayTitle}</CardTitle>
          {getStatusBadge(application.status)}
        </div>
        <CardDescription>
          Applied on {new Date(application.applied_at).toLocaleDateString()}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-sm">
          <div className="flex justify-between mb-2">
            <span>Platform: {application.platform}</span>
            {application.status === 'approved' && application.earned_amount > 0 && (
              <span className="font-medium text-green-600">{formatCurrency(application.earned_amount)} earned</span>
            )}
          </div>
          {application.view_count > 0 && (
            <div className="text-gray-600">
              Views: {application.view_count.toLocaleString()}
            </div>
          )}
          {application.notes && (
            <div className="mt-2 p-2 bg-gray-50 rounded-md">
              <p className="text-gray-700">{application.notes}</p>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter>
        <Link to={`/opportunities/${application.opportunity_id}`} className="text-sm text-primary hover:underline">
          View campaign details
        </Link>
      </CardFooter>
    </Card>
  );
};

export default Dashboard;
