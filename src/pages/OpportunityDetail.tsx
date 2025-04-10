
import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AuthRoute from '@/components/AuthRoute';
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ChevronLeft, 
  DollarSign, 
  Users, 
  Calendar, 
  Link as LinkIcon, 
  VideoIcon,
  CheckCircle,
  XCircle,
  Eye,
  Edit
} from 'lucide-react';
import { fetchOpportunityById, fetchApplicationsByOpportunity, updateApplicationStatus } from '@/services/opportunityService';
import { Opportunity, Application } from '@/types/database.types';
import { useToast } from '@/hooks/use-toast';

const OpportunityDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, userRole } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const isBrandOwner = user && opportunity && user.id === opportunity.brand_id;

  useEffect(() => {
    const loadOpportunity = async () => {
      try {
        setLoading(true);
        if (!id) return;
        
        const opportunityData = await fetchOpportunityById(id);
        setOpportunity(opportunityData);
        
        if (user && userRole === 'brand') {
          const applicationsData = await fetchApplicationsByOpportunity(id);
          setApplications(applicationsData);
        }
      } catch (error) {
        console.error('Error loading opportunity:', error);
        toast({
          title: "Error",
          description: "Failed to load opportunity details",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    loadOpportunity();
  }, [id, user, userRole, toast]);

  const handleApproveApplication = async (applicationId: string) => {
    try {
      await updateApplicationStatus(applicationId, 'approved');
      toast({
        title: "Success",
        description: "Application approved successfully",
      });
      // Update the local state
      setApplications(applications.map(app => 
        app.id === applicationId ? { ...app, status: 'approved' } : app
      ));
    } catch (error) {
      console.error('Error approving application:', error);
      toast({
        title: "Error",
        description: "Failed to approve application",
        variant: "destructive",
      });
    }
  };

  const handleRejectApplication = async (applicationId: string) => {
    try {
      await updateApplicationStatus(applicationId, 'rejected');
      toast({
        title: "Success",
        description: "Application rejected successfully",
      });
      // Update the local state
      setApplications(applications.map(app => 
        app.id === applicationId ? { ...app, status: 'rejected' } : app
      ));
    } catch (error) {
      console.error('Error rejecting application:', error);
      toast({
        title: "Error",
        description: "Failed to reject application",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-grow flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!opportunity) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-grow container mx-auto px-4 py-12">
          <Button 
            variant="ghost" 
            onClick={() => navigate(-1)}
            className="mb-4"
          >
            <ChevronLeft className="mr-2 h-4 w-4" /> Back
          </Button>
          <Card>
            <CardHeader>
              <CardTitle>Opportunity Not Found</CardTitle>
              <CardDescription>
                The opportunity you're looking for doesn't exist or has been removed
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center py-8">
              <div className="text-center">
                <Eye className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 mb-4">We couldn't find this opportunity</p>
                <Link to="/opportunities">
                  <Button>Browse Opportunities</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow py-8 px-4">
        <div className="container mx-auto max-w-4xl">
          <Button 
            variant="ghost" 
            onClick={() => navigate(-1)}
            className="mb-4"
          >
            <ChevronLeft className="mr-2 h-4 w-4" /> Back
          </Button>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <Card>
                <CardHeader>
                  <div className="flex flex-col md:flex-row md:justify-between md:items-start">
                    <div>
                      <CardTitle className="text-2xl mb-2">{opportunity.title}</CardTitle>
                      <CardDescription>
                        By {opportunity.brand}
                      </CardDescription>
                    </div>
                    <Badge className="mt-2 md:mt-0" variant="outline">
                      ${opportunity.payment_rate}/1k views
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Campaign Description</h3>
                    <p className="text-gray-700 whitespace-pre-line">{opportunity.description}</p>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Content Requirements</h3>
                    <p className="text-gray-700 whitespace-pre-line">{opportunity.requirements}</p>
                  </div>
                  
                  {opportunity.sample_video_url && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Sample Content</h3>
                      <div className="rounded-lg overflow-hidden bg-gray-100 aspect-video">
                        <video 
                          src={opportunity.sample_video_url} 
                          controls
                          className="w-full h-full object-contain"
                          poster="/placeholder.svg"
                        />
                      </div>
                      <p className="text-sm text-gray-500 mt-2">
                        This is a sample video showing what type of content the brand is looking for
                      </p>
                    </div>
                  )}
                  
                  <div className="flex flex-wrap gap-2">
                    {opportunity.tags.map((tag, index) => (
                      <Badge key={index} variant="secondary">{tag}</Badge>
                    ))}
                  </div>
                </CardContent>
                <CardFooter className="border-t pt-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="flex flex-col md:flex-row gap-4 md:gap-8">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-5 w-5 text-gray-500" />
                      <div>
                        <p className="text-sm font-medium">Budget</p>
                        <p className="text-gray-700">${opportunity.total_budget}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Users className="h-5 w-5 text-gray-500" />
                      <div>
                        <p className="text-sm font-medium">Cap Per Creator</p>
                        <p className="text-gray-700">${opportunity.cap_per_creator}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-gray-500" />
                      <div>
                        <p className="text-sm font-medium">Posted</p>
                        <p className="text-gray-700">
                          {new Date(opportunity.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  {userRole === 'creator' && (
                    <Link to={`/opportunities/${id}/apply`}>
                      <Button>
                        Apply Now
                      </Button>
                    </Link>
                  )}
                </CardFooter>
              </Card>
            </div>
            
            <div className="md:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle>Campaign Status</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Status</span>
                    <Badge 
                      className={opportunity.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}
                    >
                      {opportunity.status === 'active' ? 'Active' : opportunity.status === 'draft' ? 'Draft' : 'Closed'}
                    </Badge>
                  </div>
                  
                  {isBrandOwner && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Applications</span>
                      <Badge variant="outline" className="bg-gray-50">
                        {applications.length}
                      </Badge>
                    </div>
                  )}
                </CardContent>
                {isBrandOwner && (
                  <CardFooter className="border-t pt-4 flex flex-col gap-2">
                    <Link to={`/edit-opportunity/${id}`} className="w-full">
                      <Button 
                        variant="outline" 
                        className="w-full"
                      >
                        <Edit className="mr-2 h-4 w-4" />
                        Edit Campaign
                      </Button>
                    </Link>
                  </CardFooter>
                )}
              </Card>
            </div>
          </div>
          
          {isBrandOwner && applications.length > 0 && (
            <div className="mt-8">
              <Card>
                <CardHeader>
                  <CardTitle>Creator Applications ({applications.length})</CardTitle>
                  <CardDescription>
                    Review and manage creator submissions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="pending" className="space-y-4">
                    <TabsList>
                      <TabsTrigger value="pending">
                        Pending ({applications.filter(app => app.status === 'pending').length})
                      </TabsTrigger>
                      <TabsTrigger value="approved">
                        Approved ({applications.filter(app => app.status === 'approved').length})
                      </TabsTrigger>
                      <TabsTrigger value="rejected">
                        Rejected ({applications.filter(app => app.status === 'rejected').length})
                      </TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="pending">
                      {applications.filter(app => app.status === 'pending').length === 0 ? (
                        <p className="text-center py-8 text-gray-500">No pending applications</p>
                      ) : (
                        <div className="divide-y">
                          {applications
                            .filter(app => app.status === 'pending')
                            .map((application) => (
                              <div key={application.id} className="py-4 first:pt-0 last:pb-0">
                                <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                                  <div>
                                    <h4 className="font-semibold">{application.creator_name}</h4>
                                    <p className="text-sm text-gray-500">
                                      Applied {new Date(application.applied_at).toLocaleDateString()}
                                    </p>
                                  </div>
                                  <div className="flex flex-col gap-4">
                                    <div className="rounded-lg overflow-hidden bg-gray-100 aspect-video w-full max-w-sm">
                                      <video 
                                        src={application.content_url} 
                                        controls
                                        className="w-full h-full object-contain"
                                        poster="/placeholder.svg"
                                      />
                                    </div>
                                    <div className="flex items-center justify-between">
                                      {application.social_media_link && (
                                        <a
                                          href={application.social_media_link}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="flex items-center text-gray-700 hover:text-brand-600"
                                        >
                                          <LinkIcon className="mr-2 h-4 w-4" />
                                          View on Social Media
                                        </a>
                                      )}
                                      <div className="flex gap-2">
                                        <Button 
                                          size="sm" 
                                          variant="outline" 
                                          className="text-red-600 border-red-200 hover:bg-red-50"
                                          onClick={() => handleRejectApplication(application.id)}
                                        >
                                          <XCircle className="mr-2 h-4 w-4" />
                                          Reject
                                        </Button>
                                        <Button 
                                          size="sm"
                                          onClick={() => handleApproveApplication(application.id)}
                                        >
                                          <CheckCircle className="mr-2 h-4 w-4" />
                                          Approve
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))
                          }
                        </div>
                      )}
                    </TabsContent>
                    
                    <TabsContent value="approved">
                      {applications.filter(app => app.status === 'approved').length === 0 ? (
                        <p className="text-center py-8 text-gray-500">No approved applications</p>
                      ) : (
                        <div className="divide-y">
                          {applications
                            .filter(app => app.status === 'approved')
                            .map((application) => (
                              <div key={application.id} className="py-4 first:pt-0 last:pb-0">
                                <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                                  <div>
                                    <h4 className="font-semibold">{application.creator_name}</h4>
                                    <div className="flex items-center gap-4 mt-1">
                                      <p className="text-sm text-gray-500">
                                        Views: {application.view_count.toLocaleString()}
                                      </p>
                                      <p className="text-sm text-gray-500">
                                        Earned: ${application.earned_amount.toFixed(2)}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex flex-col gap-2">
                                    <div className="rounded-lg overflow-hidden bg-gray-100 aspect-video w-full max-w-sm">
                                      <video 
                                        src={application.content_url} 
                                        controls
                                        className="w-full h-full object-contain"
                                        poster="/placeholder.svg"
                                      />
                                    </div>
                                    {application.social_media_link && (
                                      <a
                                        href={application.social_media_link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center text-gray-700 hover:text-brand-600"
                                      >
                                        <LinkIcon className="mr-2 h-4 w-4" />
                                        View on Social Media
                                      </a>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))
                          }
                        </div>
                      )}
                    </TabsContent>
                    
                    <TabsContent value="rejected">
                      {applications.filter(app => app.status === 'rejected').length === 0 ? (
                        <p className="text-center py-8 text-gray-500">No rejected applications</p>
                      ) : (
                        <div className="divide-y">
                          {applications
                            .filter(app => app.status === 'rejected')
                            .map((application) => (
                              <div key={application.id} className="py-4 first:pt-0 last:pb-0">
                                <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                                  <div>
                                    <h4 className="font-semibold">{application.creator_name}</h4>
                                    <p className="text-sm text-gray-500">
                                      Applied {new Date(application.applied_at).toLocaleDateString()}
                                    </p>
                                  </div>
                                  <div className="flex flex-col gap-2">
                                    <div className="rounded-lg overflow-hidden bg-gray-100 aspect-video w-full max-w-sm">
                                      <video 
                                        src={application.content_url} 
                                        controls
                                        className="w-full h-full object-contain"
                                        poster="/placeholder.svg"
                                      />
                                    </div>
                                    {application.social_media_link && (
                                      <a
                                        href={application.social_media_link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center text-gray-700 hover:text-brand-600"
                                      >
                                        <LinkIcon className="mr-2 h-4 w-4" />
                                        View on Social Media
                                      </a>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))
                          }
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default OpportunityDetail;
