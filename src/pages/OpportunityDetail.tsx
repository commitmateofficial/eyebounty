import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchOpportunityById, fetchApplicationsByOpportunity, updateApplicationStatus } from '@/services/opportunityService';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DollarSign, Users, Edit, ChevronLeft, Eye, Clock, CheckCircle, XCircle, ExternalLink } from 'lucide-react';
import MediaSection from '@/components/OpportunityDetail/MediaSection';
import VideoPlayer from '@/components/VideoPlayer';

const OpportunityDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { user, userRole } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [hasApplied, setHasApplied] = useState(false);
  const [isProcessing, setIsProcessing] = useState<Record<string, boolean>>({});

  console.log('OpportunityDetail: Component mounted with id:', id);
  console.log('OpportunityDetail: User:', user);
  console.log('OpportunityDetail: User role:', userRole);

  // Fetch opportunity data
  const { data: opportunity, isLoading, error } = useQuery({
    queryKey: ['opportunity', id],
    queryFn: async () => {
      console.log('OpportunityDetail: Fetching opportunity with id:', id);
      if (!id) {
        console.log('OpportunityDetail: No id provided');
        return null;
      }
      try {
        const result = await fetchOpportunityById(id);
        console.log('OpportunityDetail: Fetched opportunity:', result);
        return result;
      } catch (error) {
        console.error('OpportunityDetail: Error fetching opportunity:', error);
        throw error;
      }
    },
    enabled: !!id,
  });

  // Check if the user has already applied to this opportunity
  const { data: applications, refetch: refetchApplications } = useQuery({
    queryKey: ['applications', id],
    queryFn: async () => {
      console.log('OpportunityDetail: Fetching applications for opportunity:', id);
      if (!id) return null;
      try {
        const result = await fetchApplicationsByOpportunity(id);
        console.log('OpportunityDetail: Fetched applications:', result);
        return result;
      } catch (error) {
        console.error('OpportunityDetail: Error fetching applications:', error);
        return [];
      }
    },
    enabled: !!id,
  });

  React.useEffect(() => {
    console.log('OpportunityDetail: Checking if user has applied');
    console.log('OpportunityDetail: User:', user);
    console.log('OpportunityDetail: Applications:', applications);
    
    if (user && applications) {
      const userApplication = applications.find(app => app.creator_id === user.id);
      console.log('OpportunityDetail: User application found:', userApplication);
      setHasApplied(!!userApplication);
    }
  }, [user, applications]);

  // Check if the current user is the owner
  const isOwner = user && opportunity && user.id === opportunity.brand_id;
  console.log('OpportunityDetail: Is owner:', isOwner);

  // Handle application status updates (approve/reject)
  const handleUpdateStatus = async (applicationId: string, status: 'approved' | 'rejected', notes?: string) => {
    try {
      setIsProcessing(prev => ({ ...prev, [applicationId]: true }));
      await updateApplicationStatus(applicationId, status, notes);
      await refetchApplications();
      toast({
        title: `Application ${status === 'approved' ? 'Approved' : 'Rejected'}`,
        description: `The application has been ${status}.`,
      });
    } catch (error) {
      console.error(`Error ${status === 'approved' ? 'approving' : 'rejecting'} application:`, error);
      toast({
        title: 'Error',
        description: `Failed to ${status === 'approved' ? 'approve' : 'reject'} application. Please try again.`,
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(prev => ({ ...prev, [applicationId]: false }));
    }
  };

  console.log('OpportunityDetail: Loading state:', isLoading);
  console.log('OpportunityDetail: Error state:', error);
  console.log('OpportunityDetail: Opportunity data:', opportunity);

  if (isLoading) {
    console.log('OpportunityDetail: Rendering loading state');
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-grow flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !opportunity) {
    console.log('OpportunityDetail: Rendering error state');
    console.error('OpportunityDetail: Error details:', error);
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-grow">
          <div className="container mx-auto max-w-3xl py-8 px-4">
            <Card>
              <CardContent className="p-6">
                <p className="text-red-500">Error loading opportunity. It may not exist or has been removed.</p>
                {error && (
                  <p className="text-red-400 text-sm mt-2">
                    Error details: {error instanceof Error ? error.message : 'Unknown error'}
                  </p>
                )}
                <Link to="/opportunities" className="text-primary hover:underline block mt-4">
                  Browse other opportunities
                </Link>
              </CardContent>
            </Card>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  console.log('OpportunityDetail: Rendering opportunity details');

  // Group applications by status
  const pendingApplications = applications?.filter(app => app.status === 'pending') || [];
  const approvedApplications = applications?.filter(app => app.status === 'approved') || [];
  const rejectedApplications = applications?.filter(app => app.status === 'rejected') || [];

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      
      <main className="flex-grow py-8 px-4">
        <div className="container mx-auto max-w-4xl">
          {/* Back button */}
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="mb-4"
          >
            <ChevronLeft className="mr-2 h-4 w-4" /> Back
          </Button>
          
          <div className="mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold">{opportunity.title}</h1>
                <p className="text-gray-600 mt-1">By {opportunity.brand}</p>
              </div>
              
              <div className="flex flex-wrap gap-2">
                {isOwner ? (
                  <Link to={`/edit-opportunity/${id}`}>
                    <Button variant="outline" className="flex items-center gap-2">
                      <Edit className="h-4 w-4" /> Edit Campaign
                    </Button>
                  </Link>
                ) : userRole === 'creator' && (
                  hasApplied ? (
                    <Button disabled>
                      Already Applied
                    </Button>
                  ) : (
                    <Link to={`/opportunities/${id}/apply`}>
                      <Button>Apply Now</Button>
                    </Link>
                  )
                )}
              </div>
            </div>
            
            <div className="flex flex-wrap gap-2 mt-4">
              {opportunity.tags && opportunity.tags.map((tag, index) => (
                <Badge key={index} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Campaign Description</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none">
                  <p className="whitespace-pre-line">{opportunity.description}</p>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Payment Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-gray-500" />
                  <div>
                    <p className="text-sm text-gray-500">Payment Rate</p>
                    <p className="font-medium">${opportunity.payment_rate} per 1,000 views</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-gray-500" />
                  <div>
                    <p className="text-sm text-gray-500">Total Budget</p>
                    <p className="font-medium">${opportunity.total_budget.toLocaleString()}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-gray-500" />
                  <div>
                    <p className="text-sm text-gray-500">Maximum Per Creator</p>
                    <p className="font-medium">${opportunity.cap_per_creator.toLocaleString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          
          {(opportunity.sample_video_url || (opportunity.product_images && opportunity.product_images.length > 0)) && (
            <MediaSection 
              videoUrl={opportunity.sample_video_url} 
              productImages={opportunity.product_images}
              className="mb-6" 
            />
          )}
          
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Content Requirements</CardTitle>
              <CardDescription>What we're looking for in your content</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none">
                <p className="whitespace-pre-line">{opportunity.requirements}</p>
              </div>
            </CardContent>
            <CardFooter>
              {userRole === 'creator' && !isOwner && (
                hasApplied ? (
                  <Button disabled className="w-full sm:w-auto">
                    Already Applied
                  </Button>
                ) : (
                  <Link to={`/opportunities/${id}/apply`} className="w-full sm:w-auto">
                    <Button className="w-full">Apply For This Campaign</Button>
                  </Link>
                )
              )}
            </CardFooter>
          </Card>
          
          {/* Applications section for brand owners */}
          {isOwner && applications && (
            <Card>
              <CardHeader>
                <CardTitle>Campaign Applications</CardTitle>
                <div className="flex gap-4 mt-2">
                  <div className="flex items-center gap-1 text-blue-600 text-sm">
                    <Clock className="h-4 w-4" />
                    <span>{pendingApplications.length} pending</span>
                  </div>
                  <div className="flex items-center gap-1 text-green-600 text-sm">
                    <CheckCircle className="h-4 w-4" />
                    <span>{approvedApplications.length} approved</span>
                  </div>
                  <div className="flex items-center gap-1 text-red-600 text-sm">
                    <XCircle className="h-4 w-4" />
                    <span>{rejectedApplications.length} rejected</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {pendingApplications.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-medium mb-3">Pending Applications</h3>
                    <div className="grid grid-cols-1 gap-4">
                      {pendingApplications.map(app => (
                        <div key={app.id} className="border rounded-lg p-4">
                          <div className="flex justify-between mb-2">
                            <h4 className="font-medium">{app.creator_name}</h4>
                            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">Pending</span>
                          </div>
                          <div className="text-sm text-gray-600 mb-2">
                            Platform: {app.platform}
                          </div>
                          
                          {/* Content preview if available */}
                          {app.content_url && (
                            <div className="mb-3">
                              <p className="text-sm text-gray-600 mb-1">Submitted Content:</p>
                              <div className="w-full max-w-lg mx-auto">
                                <VideoPlayer 
                                  src={app.content_url} 
                                  className="rounded-lg mb-2" 
                                  height={180}
                                  autoplay={false}
                                  muted={true}
                                  compact={true}
                                />
                              </div>
                            </div>
                          )}
                          
                          {/* Social media link */}
                          {app.social_media_link && (
                            <div className="flex items-center gap-1 mb-2 text-sm">
                              <span className="text-gray-600">Social Media:</span>
                              <a 
                                href={app.social_media_link} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="text-brand-600 hover:underline flex items-center"
                              >
                                View Profile <ExternalLink className="h-3 w-3 ml-1" />
                              </a>
                            </div>
                          )}
                          
                          <div className="text-sm text-gray-500 mb-3">
                            Applied on {new Date(app.applied_at).toLocaleDateString()}
                          </div>
                          
                          <div className="flex gap-2 mt-2">
                            <Button 
                              size="sm" 
                              onClick={() => handleUpdateStatus(app.id, 'approved')}
                              disabled={isProcessing[app.id]}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              {isProcessing[app.id] ? 'Processing...' : 'Approve'}
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              onClick={() => handleUpdateStatus(app.id, 'rejected', 'Does not meet our requirements')}
                              disabled={isProcessing[app.id]}
                              className="text-red-600 hover:text-red-700 border-red-200"
                            >
                              {isProcessing[app.id] ? 'Processing...' : 'Reject'}
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {approvedApplications.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-medium mb-3">Approved Applications</h3>
                    <div className="grid grid-cols-1 gap-4">
                      {approvedApplications.map(app => (
                        <div key={app.id} className="border rounded-lg p-4">
                          <div className="flex justify-between mb-2">
                            <h4 className="font-medium">{app.creator_name}</h4>
                            <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">Approved</span>
                          </div>
                          <div className="text-sm text-gray-600 mb-2">
                            Platform: {app.platform}
                          </div>
                          
                          {/* Content preview if available */}
                          {app.content_url && (
                            <div className="mb-3">
                              <p className="text-sm text-gray-600 mb-1">Submitted Content:</p>
                              <div className="w-full max-w-lg mx-auto">
                                <VideoPlayer 
                                  src={app.content_url} 
                                  className="rounded-lg mb-2" 
                                  height={180}
                                  autoplay={false}
                                  muted={true}
                                  compact={true}
                                />
                              </div>
                            </div>
                          )}
                          
                          {/* Social media link */}
                          {app.social_media_link && (
                            <div className="flex items-center gap-1 mb-2 text-sm">
                              <span className="text-gray-600">Social Media:</span>
                              <a 
                                href={app.social_media_link} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="text-brand-600 hover:underline flex items-center"
                              >
                                View Profile <ExternalLink className="h-3 w-3 ml-1" />
                              </a>
                            </div>
                          )}
                          
                          <div className="text-sm">
                            <div className="flex justify-between text-gray-500">
                              <span>Views: {app.view_count.toLocaleString()}</span>
                              <span className="font-medium text-green-600">${app.earned_amount} earned</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {rejectedApplications.length > 0 && (
                  <div>
                    <h3 className="text-lg font-medium mb-3">Rejected Applications</h3>
                    <div className="grid grid-cols-1 gap-4">
                      {rejectedApplications.map(app => (
                        <div key={app.id} className="border rounded-lg p-4 opacity-75">
                          <div className="flex justify-between mb-2">
                            <h4 className="font-medium">{app.creator_name}</h4>
                            <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">Rejected</span>
                          </div>
                          <div className="text-sm text-gray-600 mb-2">
                            Platform: {app.platform}
                          </div>
                          
                          {/* Content preview if available */}
                          {app.content_url && (
                            <div className="mb-3">
                              <p className="text-sm text-gray-600 mb-1">Submitted Content:</p>
                              <div className="w-full max-w-lg mx-auto">
                                <VideoPlayer 
                                  src={app.content_url} 
                                  className="rounded-lg mb-2" 
                                  height={180}
                                  autoplay={false}
                                  muted={true}
                                  compact={true}
                                />
                              </div>
                            </div>
                          )}
                          
                          {app.notes && (
                            <div className="mt-2 p-2 bg-gray-50 rounded-md">
                              <p className="text-sm text-gray-700">Notes: {app.notes}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {!pendingApplications.length && !approvedApplications.length && !rejectedApplications.length && (
                  <div className="text-center py-6">
                    <p className="text-gray-500">No applications received yet.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default OpportunityDetail;
