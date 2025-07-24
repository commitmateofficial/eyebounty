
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
import SimpleVideoPlayer from '@/components/OpportunityDetail/SimpleVideoPlayer';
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
import { ChevronLeft, LinkIcon, Upload } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const applicationSchema = z.object({
  platform: z.enum(["tiktok", "instagram", "youtube", "other"], {
    required_error: "Please select a platform",
  }),
  social_media_link: z.string().url("Please enter a valid URL"),
});

type ApplicationFormValues = z.infer<typeof applicationSchema>;

const ApplyOpportunity = () => {
  const { id } = useParams<{ id: string }>();
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [contentVideo, setContentVideo] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const form = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      platform: undefined,
      social_media_link: '',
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

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) { // 50MB limit
        toast({
          title: "File too large",
          description: "Video must be less than 50MB",
          variant: "destructive",
        });
        return;
      }
      
      setContentVideo(file);
      
      // Create preview URL
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);
      
      return () => {
        URL.revokeObjectURL(objectUrl);
      };
    }
  };

  const uploadVideo = async (): Promise<string> => {
    if (!contentVideo || !user) return '';
    
    // Upload to Supabase Storage
    // Sanitize filename to remove special characters and emojis
    const sanitizedName = contentVideo.name
      .replace(/[^\w\s.-]/g, '') // Remove special chars and emojis
      .replace(/\s+/g, '_')      // Replace spaces with underscores
      .trim();
    
    const fileName = `${user.id}/applications/${Date.now()}-${sanitizedName}`;
    
    const { data, error } = await supabase.storage
      .from('campaign-assets')
      .upload(fileName, contentVideo, {
        cacheControl: '3600',
        upsert: false,
      });
    
    if (error) {
      console.error('Error uploading video:', error);
      throw new Error('Failed to upload video');
    }
    
    // Get public URL
    const { data: urlData } = supabase.storage
      .from('campaign-assets')
      .getPublicUrl(fileName);
    
    return urlData.publicUrl;
  };

  const onSubmit = async (data: ApplicationFormValues) => {
    if (!user || !opportunity || !contentVideo) {
      toast({
        title: "Missing information",
        description: "Please upload a video and fill all required fields",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);
    try {
      // Upload video first
      const videoUrl = await uploadVideo();
      
      // Create application
      await createApplication({
        opportunity_id: opportunity.id,
        creator_id: user.id,
        creator_name: user.user_metadata?.name || user.email || 'Creator',
        content_url: videoUrl,
        platform: data.platform,
        status: 'pending',
        social_media_link: data.social_media_link,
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
      setUploadProgress(0);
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
                
                {opportunity.sample_video_url && (
                  <div className="mb-6">
                    <h3 className="text-sm font-medium mb-2">Sample Content</h3>
                    <div className="flex justify-center">
                      <SimpleVideoPlayer 
                        src={opportunity.sample_video_url} 
                        className="rounded-lg shadow-lg"
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-2 text-center">
                      Reference video from the brand
                    </p>
                  </div>
                )}
                
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {/* Video Upload */}
                    <div>
                      <FormLabel>Upload Your Content</FormLabel>
                      <div className="mt-2">
                        {!previewUrl ? (
                          <div className="flex items-center justify-center w-full">
                            <label
                              htmlFor="video-upload"
                              className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100"
                            >
                              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <Upload className="w-8 h-8 mb-2 text-gray-500" />
                                <p className="mb-2 text-sm text-gray-500">
                                  <span className="font-semibold">Click to upload</span> or drag and drop
                                </p>
                                <p className="text-xs text-gray-500">
                                  MP4, MOV, or other video formats (MAX. 50MB)
                                </p>
                              </div>
                              <input
                                id="video-upload"
                                type="file"
                                className="hidden"
                                accept="video/*"
                                onChange={handleVideoUpload}
                                required
                              />
                            </label>
                          </div>
                        ) : (
                          <div>
                            <div className="flex justify-center mb-2">
                              <SimpleVideoPlayer 
                                src={previewUrl} 
                                className="rounded-lg shadow-lg"
                              />
                            </div>
                            <div className="flex justify-between items-center">
                              <p className="text-sm text-gray-500">
                                {contentVideo?.name} ({(contentVideo?.size || 0) / (1024 * 1024) < 1 
                                  ? `${((contentVideo?.size || 0) / 1024).toFixed(2)} KB` 
                                  : `${((contentVideo?.size || 0) / (1024 * 1024)).toFixed(2)} MB`})
                              </p>
                              <Button 
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setContentVideo(null);
                                  setPreviewUrl(null);
                                }}
                              >
                                Remove
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                      {!contentVideo && (
                        <p className="text-xs text-red-500 mt-1">
                          * Video upload is required
                        </p>
                      )}
                    </div>
                    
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
                    
                    <FormField
                      control={form.control}
                      name="social_media_link"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Social Media Link</FormLabel>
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
                            Paste the link to your post (TikTok, Instagram Reel, YouTube Short, etc.)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <Button type="submit" className="w-full" disabled={isSubmitting || !contentVideo}>
                      {isSubmitting ? (uploadProgress > 0 ? `Uploading... ${uploadProgress}%` : 'Submitting...') : 'Submit Application'}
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
