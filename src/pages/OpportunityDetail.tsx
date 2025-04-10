
import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchOpportunityById, fetchApplicationsByOpportunity } from '@/services/opportunityService';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DollarSign, Users, Edit, ChevronLeft, Eye } from 'lucide-react';
import MediaSection from '@/components/OpportunityDetail/MediaSection';

const OpportunityDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { user, userRole } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [hasApplied, setHasApplied] = useState(false);

  // Fetch opportunity data
  const { data: opportunity, isLoading, error } = useQuery({
    queryKey: ['opportunity', id],
    queryFn: async () => {
      if (!id) return null;
      return fetchOpportunityById(id);
    },
    enabled: !!id,
  });

  // Check if the user has already applied to this opportunity
  const { data: applications } = useQuery({
    queryKey: ['applications', id],
    queryFn: async () => {
      if (!id || !user) return null;
      return fetchApplicationsByOpportunity(id);
    },
    enabled: !!id && !!user,
  });

  React.useEffect(() => {
    if (user && applications) {
      const userApplication = applications.find(app => app.creator_id === user.id);
      setHasApplied(!!userApplication);
    }
  }, [user, applications]);

  // Check if the current user is the owner
  const isOwner = user && opportunity && user.id === opportunity.brand_id;

  if (isLoading) {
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
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-grow">
          <div className="container mx-auto max-w-3xl py-8 px-4">
            <Card>
              <CardContent className="p-6">
                <p className="text-red-500">Error loading opportunity. It may not exist or has been removed.</p>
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
              {opportunity.tags.map((tag, index) => (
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
          
          <MediaSection 
            videoUrl={opportunity.sample_video_url} 
            productImages={opportunity.product_images}
            className="mb-6" 
          />
          
          <Card>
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
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default OpportunityDetail;
