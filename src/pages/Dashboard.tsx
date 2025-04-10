
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchBrandOpportunities, fetchApplicationsByCreator, fetchOpportunities, fetchOpportunityById } from '@/services/opportunityService';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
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
import { Plus, BarChart3, Briefcase, FileText } from 'lucide-react';
import OpportunityCard from '@/components/OpportunityCard';
import AnalyticsDashboard from '@/components/AnalyticsDashboard';
import { Application, Opportunity } from '@/types/database.types';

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

  // Fetch all opportunities for creators to browse
  const { data: allOpportunities, isLoading: isLoadingAllOpportunities } = useQuery({
    queryKey: ['allOpportunities'],
    queryFn: fetchOpportunities,
    enabled: !!userId && userRole === 'creator',
  });

  // Fetch applications data for creators
  const { data: creatorApplications } = useQuery({
    queryKey: ['creatorApplications', userId],
    queryFn: () => fetchApplicationsByCreator(userId),
    enabled: !!userId && userRole === 'creator',
  });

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
    return (
      <div className="container mx-auto max-w-7xl py-8 px-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold">Brand Dashboard</h1>
            <p className="text-gray-600 mt-1">
              Manage your creator marketing campaigns
            </p>
          </div>
          <Link to="/create-opportunity">
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Create New Campaign
            </Button>
          </Link>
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
                {opportunities.map((opp) => (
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

          <TabsContent value="applications" className="space-y-6">
            <h2 className="text-2xl font-semibold">Applications</h2>
            <Card>
              <CardHeader>
                <CardTitle>Coming Soon</CardTitle>
                <CardDescription>
                  Application management will be available in a future update.
                </CardDescription>
              </CardHeader>
            </Card>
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Creator Dashboard</h1>
          <p className="text-gray-600 mt-1">
            Find and manage your brand collaborations
          </p>
        </div>

        <Tabs defaultValue="opportunities" className="space-y-6">
          <TabsList className="grid w-full md:w-auto md:inline-grid grid-cols-2">
            <TabsTrigger value="opportunities">Opportunities</TabsTrigger>
            <TabsTrigger value="myApplications">My Applications</TabsTrigger>
          </TabsList>

          <TabsContent value="opportunities" className="space-y-6">
            <h3 className="text-xl font-semibold mb-4">Available Opportunities</h3>
            {isLoadingAllOpportunities ? (
              <div className="flex justify-center p-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
              </div>
            ) : allOpportunities && allOpportunities.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {allOpportunities.map((opp) => (
                  <OpportunityCard key={opp.id} {...opp} />
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-6 text-center">
                  <p className="text-gray-500 mb-4">No opportunities available at the moment.</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="myApplications">
            <div className="space-y-4">
              <h3 className="text-xl font-semibold mb-4">My Applications</h3>
              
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
                <div className="grid grid-cols-1 gap-4">
                  {creatorApplications.map((application: Application) => (
                    <ApplicationCard key={application.id} application={application} />
                  ))}
                </div>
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
const ApplicationCard = ({ application }: { application: Application }) => {
  const { data: opportunity } = useQuery({
    queryKey: ['opportunity', application.opportunity_id],
    queryFn: () => fetchOpportunityById(application.opportunity_id),
  });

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
          <CardTitle className="text-lg">{opportunity?.title || 'Loading...'}</CardTitle>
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
            {application.status === 'approved' && (
              <span className="font-medium text-green-600">${application.earned_amount} earned</span>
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
