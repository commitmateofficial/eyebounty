
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { fetchBrandOpportunities } from '@/services/opportunityService';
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

const Dashboard = () => {
  const { user, userRole } = useAuth();
  const [activeTab, setActiveTab] = useState('opportunities');
  const { toast } = useToast();

  const userId = user?.id as string;

  // Fetch opportunities data
  const { data: opportunities, isLoading, error } = useQuery({
    queryKey: ['brandOpportunities', userId],
    queryFn: () => fetchBrandOpportunities(userId),
    enabled: !!userId && userRole === 'brand',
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
            <Card>
              <CardHeader>
                <CardTitle>Find Opportunities</CardTitle>
                <CardDescription>
                  Browse available brand collaborations
                </CardDescription>
              </CardHeader>
              <CardFooter>
                <Link to="/opportunities" className="w-full">
                  <Button className="w-full">Browse Opportunities</Button>
                </Link>
              </CardFooter>
            </Card>
          </TabsContent>

          <TabsContent value="myApplications">
            <Card>
              <CardHeader>
                <CardTitle>My Applications</CardTitle>
                <CardDescription>
                  View and manage your submitted applications
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p>Coming soon: Track your application status here.</p>
              </CardContent>
            </Card>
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

export default Dashboard;
