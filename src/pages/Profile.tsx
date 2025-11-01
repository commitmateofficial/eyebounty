
import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from '@/integrations/supabase/client';
import { fetchApplicationsByCreator, fetchOpportunityById, fetchBrandOpportunities, fetchBrandAnalytics } from '@/services/opportunityService';
import { Upload, User, Edit, TrendingUp, DollarSign, BarChart4, Clock, CheckCircle, XCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import OpportunityCard from '@/components/OpportunityCard';
import { Application, Opportunity } from '@/types/database.types';

// Define an extended Application type that includes opportunity data
interface ApplicationWithOpportunity extends Application {
  opportunity?: Opportunity;
}

const Profile = () => {
  const { user, userRole } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [userName, setUserName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [searchBrandCampaigns, setSearchBrandCampaigns] = useState('');
  const [searchCreatorApps, setSearchCreatorApps] = useState('');
  const [searchBrandAnalytics, setSearchBrandAnalytics] = useState('');

  // Fetch creator applications with opportunities
  const { data: applications } = useQuery({
    queryKey: ['applications', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const apps = await fetchApplicationsByCreator(user.id);
      
      // Fetch opportunity details for each application
      const appsWithOpportunities: ApplicationWithOpportunity[] = await Promise.all(
        apps.map(async (app) => {
          const opportunity = await fetchOpportunityById(app.opportunity_id);
          return { ...app, opportunity };
        })
      );
      
      return appsWithOpportunities;
    },
    enabled: !!user && userRole === 'creator',
  });
  
  // Calculate creator analytics
  const pendingApplications = applications?.filter(app => app.status === 'pending') || [];
  const approvedApplications = applications?.filter(app => app.status === 'approved') || [];
  const rejectedApplications = applications?.filter(app => app.status === 'rejected') || [];
  const totalEarnings = approvedApplications.reduce((sum, app) => sum + app.earned_amount, 0);
  const totalViews = approvedApplications.reduce((sum, app) => sum + app.view_count, 0);

  useEffect(() => {
    if (user) {
      setUserName(user.user_metadata?.name || user.email?.split('@')[0] || '');
      setAvatarUrl(user.user_metadata?.avatar_url || null);
    }
  }, [user]);

  // Fetch brand opportunities when viewing profile as brand
  const { data: brandOpportunities, isLoading: isLoadingBrandOpps } = useQuery({
    queryKey: ['brandProfileOpportunities', user?.id],
    queryFn: () => fetchBrandOpportunities(user!.id),
    enabled: !!user && userRole === 'brand',
  });

  const { data: brandAnalytics } = useQuery({
    queryKey: ['brandAnalyticsProfile', user?.id],
    queryFn: () => fetchBrandAnalytics(user!.id),
    enabled: !!user && userRole === 'brand',
  });

  const brandOpportunityIds = (brandOpportunities || []).map(o => o.id);
  const { data: brandApplications } = useQuery({
    queryKey: ['brandApplicationsProfile', user?.id, brandOpportunityIds],
    queryFn: async () => {
      if (!user || userRole !== 'brand' || brandOpportunityIds.length === 0) return [] as Application[];
      const { data, error } = await supabase
        .from('applications')
        .select('*')
        .in('opportunity_id', brandOpportunityIds);
      if (error) throw error;
      return (data || []) as Application[];
    },
    enabled: !!user && userRole === 'brand' && brandOpportunityIds.length > 0,
  });

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Avatar must be less than 5MB",
          variant: "destructive",
        });
        return;
      }
      setAvatarFile(file);
      setAvatarUrl(URL.createObjectURL(file));
    }
  };

  const handleProfileUpdate = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      let newAvatarUrl = user.user_metadata?.avatar_url || null;
      
      // Upload avatar if changed
      if (avatarFile) {
        const fileName = `avatars/${user.id}/${Date.now()}-${avatarFile.name}`;
        const { data, error } = await supabase.storage
          .from('user-assets')
          .upload(fileName, avatarFile);
        
        if (error) throw error;
        
        const { data: urlData } = supabase.storage
          .from('user-assets')
          .getPublicUrl(fileName);
          
        newAvatarUrl = urlData.publicUrl;
      }
      
      // Update user metadata
      const { error } = await supabase.auth.updateUser({
        data: {
          name: userName,
          avatar_url: newAvatarUrl,
        },
      });
      
      if (error) throw error;
      
      toast({
        title: "Profile updated",
        description: "Your profile has been successfully updated.",
      });
      
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating profile:", error);
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    navigate('/login');
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow py-8 px-4">
        <div className="container mx-auto max-w-5xl">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Profile card */}
            <div className="lg:w-1/3">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle>Profile</CardTitle>
                    {!isEditing && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => setIsEditing(true)}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </Button>
                    )}
                  </div>
                  <CardDescription>
                    Manage your personal information
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {isEditing ? (
                    <div className="space-y-6">
                      <div className="flex flex-col items-center">
                        <div className="mb-4 relative">
                          <Avatar className="w-24 h-24">
                            <AvatarImage src={avatarUrl || ''} />
                            <AvatarFallback>
                              <User className="h-12 w-12 text-gray-400" />
                            </AvatarFallback>
                          </Avatar>
                          <label 
                            htmlFor="avatar-upload" 
                            className="absolute bottom-0 right-0 bg-brand-500 text-white p-1 rounded-full cursor-pointer"
                          >
                            <Upload className="h-4 w-4" />
                            <input 
                              id="avatar-upload" 
                              type="file" 
                              className="hidden" 
                              accept="image/*"
                              onChange={handleAvatarChange}
                            />
                          </label>
                        </div>
                        <p className="text-sm text-gray-500">
                          Click the upload icon to change your avatar
                        </p>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="username">Username</Label>
                        <Input 
                          id="username" 
                          value={userName} 
                          onChange={(e) => setUserName(e.target.value)} 
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input 
                          id="email" 
                          value={user.email || ''} 
                          disabled 
                          className="bg-gray-50"
                        />
                        <p className="text-xs text-gray-500">
                          Email cannot be changed
                        </p>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Account Type</Label>
                        <Input 
                          value={userRole === 'brand' ? 'Brand Account' : 'Creator Account'} 
                          disabled 
                          className="bg-gray-50"
                        />
                        <p className="text-xs text-gray-500">
                          Account type cannot be changed
                        </p>
                      </div>
                      
                      <div className="flex gap-3 pt-4">
                        <Button
                          onClick={handleProfileUpdate}
                          disabled={isLoading}
                        >
                          {isLoading ? 'Saving...' : 'Save Changes'}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setIsEditing(false)}
                          disabled={isLoading}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="flex flex-col items-center">
                        <Avatar className="w-24 h-24 mb-4">
                          <AvatarImage src={avatarUrl || ''} />
                          <AvatarFallback>
                            {userName.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <h3 className="text-xl font-medium">{userName}</h3>
                        <p className="text-gray-500">{user.email}</p>
                        <div className="mt-2 inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100">
                          {userRole === 'brand' ? 'Brand Account' : 'Creator Account'}
                        </div>
                      </div>
                      
                      <div className="border-t pt-4">
                        <p className="text-sm text-gray-500">
                          Member since {new Date(user.created_at || Date.now()).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
            
            {/* Analytics/Dashboard */}
            <div className="lg:w-2/3">
              <Card>
                <CardHeader>
                  <CardTitle>Analytics Dashboard</CardTitle>
                  <CardDescription>
                    Track your performance and activities
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {userRole === 'creator' ? (
                    <Tabs defaultValue="overview">
                      <TabsList className="grid grid-cols-3 mb-6">
                        <TabsTrigger value="overview">Overview</TabsTrigger>
                        <TabsTrigger value="applications">Applications</TabsTrigger>
                        <TabsTrigger value="earnings">Earnings</TabsTrigger>
                      </TabsList>
                      
                      <TabsContent value="overview" className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2"><BarChart4 className="h-4 w-4 text-amber-500" /><span className="font-medium">Total Views:</span> <span>{totalViews.toLocaleString()}</span></div>
                          <div className="flex items-center gap-2"><DollarSign className="h-4 w-4 text-green-500" /><span className="font-medium">Total Earnings:</span> <span>${totalEarnings.toLocaleString()}</span></div>
                          <div className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-brand-500" /><span className="font-medium">Approved Content:</span> <span>{approvedApplications.length}</span></div>
                          <div className="flex items-center gap-2"><Clock className="h-4 w-4 text-blue-500" /><span className="font-medium">Pending Applications:</span> <span>{pendingApplications.length}</span></div>
                        </div>
                      </TabsContent>
                      
                      <TabsContent value="applications">
                        <div className="space-y-4">
                          <h3 className="font-medium text-lg mb-2">Your Applications</h3>
                          <Input placeholder="Search applications" value={searchCreatorApps} onChange={(e) => setSearchCreatorApps(e.target.value)} />
                          {applications && applications.length > 0 ? (
                            <div className="space-y-4">
                              {applications
                                .filter(app => {
                                  const q = searchCreatorApps.toLowerCase();
                                  const title = app.opportunity?.title?.toLowerCase() || '';
                                  const status = (app.status || '').toLowerCase();
                                  const platform = (app.platform || '').toLowerCase();
                                  return !q || title.includes(q) || status.includes(q) || platform.includes(q);
                                })
                                .map((app) => (
                                  <ApplicationCard 
                                    key={app.id} 
                                    application={app} 
                                  />
                                ))}
                            </div>
                          ) : (
                            <div className="text-center py-8">
                              <p className="text-gray-500">You haven't applied to any opportunities yet.</p>
                              <Button className="mt-4" onClick={() => navigate('/opportunities')}>
                                Browse Opportunities
                              </Button>
                            </div>
                          )}
                        </div>
                      </TabsContent>
                      
                      <TabsContent value="earnings">
                        <div className="space-y-6">
                          <div className="bg-gray-50 p-6 rounded-lg text-center">
                            <h3 className="text-xl font-medium mb-2">Total Earnings</h3>
                            <p className="text-4xl font-bold text-green-600">${totalEarnings.toLocaleString()}</p>
                          </div>
                          
                          <div>
                            <h3 className="font-medium text-lg mb-4">Earnings Breakdown</h3>
                            
                            {approvedApplications.length > 0 ? (
                              <div className="space-y-4">
                                {approvedApplications.map((app) => (
                                  <div key={app.id} className="border rounded-lg p-4">
                                    <div className="flex justify-between mb-2">
                                      <h4 className="font-medium">{app.opportunity?.title || 'Opportunity'}</h4>
                                      <span className="text-green-600 font-medium">${app.earned_amount}</span>
                                    </div>
                                    <div className="flex justify-between text-sm text-gray-500">
                                      <span>{app.view_count.toLocaleString()} views</span>
                                      <span>Approved on {new Date(app.reviewed_at || '').toLocaleDateString()}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-center py-8">
                                <p className="text-gray-500">No earnings yet. Get your content approved to start earning!</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>
                  ) : (
                    <Tabs defaultValue="overview">
                      <TabsList className="grid grid-cols-4 mb-6">
                        <TabsTrigger value="overview">Overview</TabsTrigger>
                        <TabsTrigger value="analytics">Analytics</TabsTrigger>
                        <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
                        <TabsTrigger value="spend">Spend</TabsTrigger>
                      </TabsList>
                      
                      <TabsContent value="overview">
                        {brandOpportunities && brandOpportunities.length > 0 ? (
                          <div className="text-center py-12">
                            <p className="text-gray-700 mb-4">You have {brandOpportunities.length} campaign{brandOpportunities.length !== 1 ? 's' : ''}.</p>
                            <div className="flex justify-center gap-3">
                              <Button variant="outline" onClick={() => navigate('/dashboard')}>Open Brand Dashboard</Button>
                              <Button onClick={() => navigate('/create-opportunity')}>Create Another Campaign</Button>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-12">
                            <p className="text-gray-500 mb-4">Brand analytics will be available once you have active campaigns.</p>
                            <Button onClick={() => navigate('/create-opportunity')}>
                              Create New Campaign
                            </Button>
                          </div>
                        )}
                      </TabsContent>
                      
                      <TabsContent value="analytics" className="space-y-4">
                        <div className="mb-4">
                          <Input placeholder="Search campaigns" value={searchBrandAnalytics} onChange={(e) => setSearchBrandAnalytics(e.target.value)} />
                        </div>
                        {(() => {
                          const q = (searchBrandAnalytics || '').toLowerCase();
                          const perf = brandAnalytics?.campaignPerformance || [];
                          const filteredPerf = perf.filter(c => !q || c.title.toLowerCase().includes(q));
                          const filteredIds = new Set(filteredPerf.map(c => c.id));
                          const totalViewsSel = filteredPerf.reduce((s, c) => s + (c.views || 0), 0);
                          const campaignsCountSel = filteredPerf.length;
                          const avgViewsSel = campaignsCountSel > 0 ? Math.round(totalViewsSel / campaignsCountSel) : 0;
                          const totalApplicationsSel = filteredPerf.reduce((s, c) => s + (c.applications || 0), 0);
                          const totalSpendSel = (brandApplications || [])
                            .filter(a => filteredIds.has(a.opportunity_id))
                            .reduce((s, a) => s + (a.earned_amount || 0), 0);
                          return (
                            <div className="space-y-2">
                              <div><span className="font-medium">Total Views:</span> <span>{totalViewsSel.toLocaleString()}</span></div>
                              <div><span className="font-medium">Campaigns:</span> <span>{campaignsCountSel}</span></div>
                              <div><span className="font-medium">Avg Views per Campaign:</span> <span>{avgViewsSel.toLocaleString()}</span></div>
                              <div><span className="font-medium">Total Applications:</span> <span>{totalApplicationsSel.toLocaleString()}</span></div>
                              <div><span className="font-medium">Total Spend:</span> <span>${totalSpendSel.toLocaleString()}</span></div>
                            </div>
                          );
                        })()}
                      </TabsContent>

                      <TabsContent value="campaigns">
                        <div className="mb-4">
                          <Input placeholder="Search campaigns" value={searchBrandCampaigns} onChange={(e) => setSearchBrandCampaigns(e.target.value)} />
                        </div>
                        {isLoadingBrandOpps ? (
                          <div className="text-center py-12 text-gray-500">Loading campaigns...</div>
                        ) : brandOpportunities && brandOpportunities.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {brandOpportunities
                              .filter(opp => {
                                const q = searchBrandCampaigns.toLowerCase();
                                return !q || opp.title.toLowerCase().includes(q) || (opp.status || '').toLowerCase().includes(q);
                              })
                              .map((opp) => (
                                <OpportunityCard key={opp.id} {...opp} />
                              ))}
                          </div>
                        ) : (
                          <div className="text-center py-12">
                            <p className="text-gray-500 mb-4">You haven't created any campaigns yet.</p>
                            <Button onClick={() => navigate('/create-opportunity')}>
                              Create New Campaign
                            </Button>
                          </div>
                        )}
                      </TabsContent>
                      
                      <TabsContent value="spend">
                        <div className="text-center py-12">
                          <p className="text-gray-500 mb-4">No spend data available yet.</p>
                          <Button onClick={() => navigate('/create-opportunity')}>
                            Create New Campaign
                          </Button>
                        </div>
                      </TabsContent>
                    </Tabs>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

// Application Card component for the creator profile
const ApplicationCard = ({ application }: { application: ApplicationWithOpportunity }) => {
  const { data: opportunity } = useQuery({
    queryKey: ['opportunity', application.opportunity_id],
    queryFn: () => fetchOpportunityById(application.opportunity_id),
    enabled: !application.opportunity
  });
  
  const opportunityTitle = application.opportunity?.title || opportunity?.title || 'Loading...';
  
  const getStatusBadge = () => {
    switch (application.status) {
      case 'approved':
        return <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">Approved</span>;
      case 'rejected':
        return <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">Rejected</span>;
      default:
        return <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">Pending</span>;
    }
  };
  
  return (
    <div className="border rounded-lg p-4">
      <div className="flex justify-between mb-2">
        <h4 className="font-medium">{opportunityTitle}</h4>
        {getStatusBadge()}
      </div>
      <div className="text-sm text-gray-500 mb-3">
        Applied on {new Date(application.applied_at).toLocaleDateString()}
      </div>
      <div className="flex justify-between text-sm">
        <span>Platform: {application.platform}</span>
        {application.status === 'approved' && (
          <span className="text-green-600 font-medium">${application.earned_amount.toLocaleString()} earned</span>
        )}
      </div>
      {application.status === 'rejected' && application.notes && (
        <div className="mt-2 text-sm border-t pt-2">
          <span className="font-medium">Feedback:</span> {application.notes}
        </div>
      )}
    </div>
  );
};

export default Profile;
