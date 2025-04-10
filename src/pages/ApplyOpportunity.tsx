
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '@/context/AuthContext';
import { fetchOpportunityById, createApplication } from '@/services/opportunityService';
import { Opportunity } from '@/types/database.types';
import AuthRoute from '@/components/AuthRoute';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from '@/hooks/use-toast';
import { ChevronLeft, LinkIcon } from 'lucide-react';

const applicationSchema = z.object({
  content_url: z.string().url("Please enter a valid URL"),
  platform: z.enum(["tiktok", "instagram", "youtube", "other"], {
    required_error: "Please select a platform",
  }),
});

type ApplicationFormValues = z.infer<typeof applicationSchema>;

const ApplyOpportunity = () => {
  const { id } = useParams<{ id: string }>();
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const form = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      content_url: '',
      platform: undefined,
    },
  });

  useEffect(() => {
    const loadOpportunity = async () => {
      try {
        setLoading(true);
        if (!id) return;
        
        const opportunityData = await fetchOpportunityById(id);
        setOpportunity(opportunityData);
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
  }, [id, toast]);

  const onSubmit = async (data: ApplicationFormValues) => {
    if (!user || !opportunity) return;
    
    setIsSubmitting(true);
    try {
      await createApplication({
        opportunity_id: opportunity.id,
        creator_id: user.id,
        creator_name: user.user_metadata?.name || user.email || 'Creator',
        content_url: data.content_url,
        platform: data.platform,
        status: 'pending',
      });
      
      toast({
        title: "Success!",
        description: "Your application has been submitted.",
      });
      
      navigate('/dashboard');
    } catch (error) {
      console.error('Error submitting application:', error);
      toast({
        title: "Error",
        description: "Failed to submit application. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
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
              <p className="text-gray-500">We couldn't find this opportunity</p>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <AuthRoute allowedRoles={['creator']}>
      <div className="min-h-screen flex flex-col">
        <Navbar />
        
        <main className="flex-grow py-8 px-4">
          <div className="container mx-auto max-w-2xl">
            <Button 
              variant="ghost" 
              onClick={() => navigate(-1)}
              className="mb-4"
            >
              <ChevronLeft className="mr-2 h-4 w-4" /> Back to Opportunity
            </Button>
            
            <Card>
              <CardHeader>
                <CardTitle>Apply to: {opportunity.title}</CardTitle>
                <CardDescription>
                  Submit your content for this campaign
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-6 p-4 bg-gray-50 rounded-md">
                  <h3 className="text-sm font-medium mb-2">Campaign Requirements</h3>
                  <p className="text-sm text-gray-700">{opportunity.requirements}</p>
                </div>
                
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FormField
                      control={form.control}
                      name="content_url"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Content URL</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <LinkIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 h-4 w-4" />
                              <Input 
                                placeholder="https://www.tiktok.com/@username/video/1234567890" 
                                className="pl-9"
                                {...field} 
                              />
                            </div>
                          </FormControl>
                          <FormDescription>
                            Paste the link to your content (TikTok, Instagram Reel, YouTube Short, etc.)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="platform"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Platform</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select platform" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="tiktok">TikTok</SelectItem>
                              <SelectItem value="instagram">Instagram Reel</SelectItem>
                              <SelectItem value="youtube">YouTube Short</SelectItem>
                              <SelectItem value="other">Other Platform</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Select the platform where you've posted your content
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <Button type="submit" className="w-full" disabled={isSubmitting}>
                      {isSubmitting ? 'Submitting...' : 'Submit Application'}
                    </Button>
                  </form>
                </Form>
              </CardContent>
              <CardFooter className="flex flex-col text-sm text-gray-500 border-t pt-4">
                <p>
                  By submitting your application, you're confirming that:
                </p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>Your content follows the campaign requirements</li>
                  <li>You own the rights to the content you're submitting</li>
                  <li>You understand payment is based on verified view counts</li>
                </ul>
              </CardFooter>
            </Card>
          </div>
        </main>
        
        <Footer />
      </div>
    </AuthRoute>
  );
};

export default ApplyOpportunity;
