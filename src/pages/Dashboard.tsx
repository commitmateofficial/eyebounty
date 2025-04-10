
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Briefcase, Plus, BarChart2, FileText, Eye } from 'lucide-react';
import { fetchOpportunities, fetchApplicationsByCreator } from '@/services/opportunityService';
import { Opportunity, Application } from '@/types/database.types';
import OpportunityCard from '@/components/OpportunityCard';

const Dashboard = () => {
  const { user, userRole } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const oppsData = await fetchOpportunities();
        setOpportunities(oppsData);

        if (userRole === 'creator' && user) {
          const appsData = await fetchApplicationsByCreator(user.id);
          setApplications(appsData);
        }
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user, userRole]);

  // Filter opportunities for brands to only show their own
  const brandOpportunities = userRole === 'brand' && user 
    ? opportunities.filter(opp => opp.brand_id === user.id)
    : [];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow py-8 px-4">
        <div className="container mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
              <p className="text-gray-600">
                {userRole === 'brand' 
                  ? 'Manage your campaigns and creator partnerships'
                  : 'Find and manage your opportunities'}
              </p>
            </div>
            
            {userRole === 'brand' && (
              <Link to="/create-opportunity">
                <Button className="mt-4 md:mt-0">
                  <Plus className="mr-2 h-4 w-4" />
                  New Opportunity
                </Button>
              </Link>
            )}
          </div>
          
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
          ) : (
            <Tabs defaultValue={userRole === 'brand' ? 'campaigns' : 'opportunities'} className="space-y-6">
              {userRole === 'brand' ? (
                // Brand Dashboard Tabs
                <>
                  <TabsList className="grid w-full md:w-auto grid-cols-2 md:inline-flex">
                    <TabsTrigger value="campaigns">My Campaigns</TabsTrigger>
                    <TabsTrigger value="analytics">Analytics</TabsTrigger>
                  </TabsList>
                
                  <TabsContent value="campaigns" className="space-y-6">
                    {brandOpportunities.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {brandOpportunities.map((opportunity) => (
                          <Link to={`/opportunities/${opportunity.id}`} key={opportunity.id}>
                            <Card className="h-full hover:shadow-md transition-shadow">
                              <CardHeader>
                                <CardTitle>{opportunity.title}</CardTitle>
                                <CardDescription>
                                  ${opportunity.payment_rate}/1k views
                                </CardDescription>
                              </CardHeader>
                              <CardContent>
                                <p className="text-sm text-gray-500 mb-4">
                                  Budget: ${opportunity.total_budget} • 
                                  Cap: ${opportunity.cap_per_creator}/creator
                                </p>
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-medium">
                                    {opportunity.status === 'active' ? (
                                      <span className="text-green-600">Active</span>
                                    ) : opportunity.status === 'draft' ? (
                                      <span className="text-amber-600">Draft</span>
                                    ) : (
                                      <span className="text-gray-600">Closed</span>
                                    )}
                                  </span>
                                  <span className="text-sm text-gray-500">
                                    {new Date(opportunity.created_at).toLocaleDateString()}
                                  </span>
                                </div>
                              </CardContent>
                              <CardFooter>
                                <Button variant="outline" className="w-full">
                                  <Eye className="mr-2 h-4 w-4" />
                                  Manage Campaign
                                </Button>
                              </CardFooter>
                            </Card>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <Card>
                        <CardHeader>
                          <CardTitle>No campaigns yet</CardTitle>
                          <CardDescription>
                            Create your first campaign to start working with creators
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="flex justify-center py-8">
                          <Briefcase className="h-16 w-16 text-gray-300" />
                        </CardContent>
                        <CardFooter>
                          <Link to="/create-opportunity" className="w-full">
                            <Button className="w-full">
                              <Plus className="mr-2 h-4 w-4" />
                              Create Campaign
                            </Button>
                          </Link>
                        </CardFooter>
                      </Card>
                    )}
                  </TabsContent>
                
                  <TabsContent value="analytics">
                    <Card>
                      <CardHeader>
                        <CardTitle>Campaign Analytics</CardTitle>
                        <CardDescription>
                          Track the performance of your campaigns
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="h-80 flex items-center justify-center">
                        <div className="text-center">
                          <BarChart2 className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                          <p className="text-gray-500">Analytics coming soon</p>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </>
              ) : (
                // Creator Dashboard Tabs
                <>
                  <TabsList className="grid w-full md:w-auto grid-cols-2 md:inline-flex">
                    <TabsTrigger value="opportunities">Opportunities</TabsTrigger>
                    <TabsTrigger value="applications">My Applications</TabsTrigger>
                  </TabsList>
                
                  <TabsContent value="opportunities" className="space-y-6">
                    {opportunities.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {opportunities
                          .filter(opp => opp.status === 'active')
                          .map((opportunity) => (
                            <OpportunityCard 
                              key={opportunity.id}
                              id={opportunity.id}
                              title={opportunity.title}
                              brand={opportunity.brand}
                              brand_id={opportunity.brand_id}
                              description={opportunity.description}
                              requirements={opportunity.requirements}
                              payment_rate={opportunity.payment_rate}
                              total_budget={opportunity.total_budget}
                              cap_per_creator={opportunity.cap_per_creator}
                              created_at={opportunity.created_at}
                              status={opportunity.status}
                              tags={opportunity.tags}
                              sample_video_url={opportunity.sample_video_url}
                            />
                          ))
                        }
                      </div>
                    ) : (
                      <Card>
                        <CardHeader>
                          <CardTitle>No opportunities available</CardTitle>
                          <CardDescription>
                            Check back soon for new opportunities
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="flex justify-center py-8">
                          <FileText className="h-16 w-16 text-gray-300" />
                        </CardContent>
                      </Card>
                    )}
                  </TabsContent>
                
                  <TabsContent value="applications">
                    {applications.length > 0 ? (
                      <div className="space-y-4">
                        {applications.map((application) => {
                          // Find the corresponding opportunity
                          const opportunity = opportunities.find(
                            opp => opp.id === application.opportunity_id
                          );
                          
                          return (
                            <Card key={application.id}>
                              <CardHeader>
                                <CardTitle className="text-lg">
                                  {opportunity?.title || 'Opportunity'}
                                </CardTitle>
                                <CardDescription>
                                  Applied on {new Date(application.applied_at).toLocaleDateString()}
                                </CardDescription>
                              </CardHeader>
                              <CardContent>
                                <div className="flex items-center gap-4">
                                  <div className="bg-gray-100 rounded p-2">
                                    <p className="text-sm">
                                      Platform: <span className="font-medium">{application.platform}</span>
                                    </p>
                                  </div>
                                  <div className="bg-gray-100 rounded p-2">
                                    <p className="text-sm">
                                      Views: <span className="font-medium">{application.view_count.toLocaleString()}</span>
                                    </p>
                                  </div>
                                  <div className="bg-gray-100 rounded p-2">
                                    <p className="text-sm">
                                      Earned: <span className="font-medium">${application.earned_amount.toFixed(2)}</span>
                                    </p>
                                  </div>
                                </div>
                              </CardContent>
                              <CardFooter className="flex justify-between">
                                <span 
                                  className={`text-sm font-medium ${
                                    application.status === 'approved' 
                                      ? 'text-green-600' 
                                      : application.status === 'rejected'
                                      ? 'text-red-600'
                                      : 'text-amber-600'
                                  }`}
                                >
                                  {application.status === 'approved' 
                                    ? 'Approved' 
                                    : application.status === 'rejected'
                                    ? 'Rejected'
                                    : 'Pending Review'}
                                </span>
                                <a 
                                  href={application.content_url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-brand-600 hover:text-brand-800 text-sm font-medium"
                                >
                                  View Content
                                </a>
                              </CardFooter>
                            </Card>
                          );
                        })}
                      </div>
                    ) : (
                      <Card>
                        <CardHeader>
                          <CardTitle>No applications yet</CardTitle>
                          <CardDescription>
                            Apply to opportunities to start earning
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="flex justify-center py-8">
                          <FileText className="h-16 w-16 text-gray-300" />
                        </CardContent>
                        <CardFooter>
                          <Link to="/opportunities" className="w-full">
                            <Button variant="outline" className="w-full">
                              Browse Opportunities
                            </Button>
                          </Link>
                        </CardFooter>
                      </Card>
                    )}
                  </TabsContent>
                </>
              )}
            </Tabs>
          )}
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Dashboard;
