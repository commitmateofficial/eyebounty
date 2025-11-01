
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '@/context/AuthContext';
import { createOpportunity } from '@/services/opportunityService';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AuthRoute from '@/components/AuthRoute';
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
import { Textarea } from "@/components/ui/textarea";
import { useToast } from '@/hooks/use-toast';
import { ChevronLeft, PlusCircle, DollarSign, Tag, Upload, X, CreditCard } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { initiateCampaignFunding } from '@/services/opportunityService';

const opportunitySchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  description: z.string().min(20, "Description must be at least 20 characters"),
  requirements: z.string().min(20, "Requirements must be at least 20 characters"),
  payment_rate: z.coerce.number()
    .min(1, "Minimum payment rate is $1 per 1,000 views")
    .max(1000, "Maximum payment rate is $1,000 per 1,000 views"),
  total_budget: z.coerce.number()
    .min(100, "Minimum budget is $100")
    .max(1000000, "Maximum budget is $1,000,000"),
  cap_per_creator: z.coerce.number()
    .min(10, "Minimum cap per creator is $10")
    .max(100000, "Maximum cap per creator is $100,000"),
  sample_video_url: z.string().url("Please enter a valid URL").optional().or(z.literal('')),
  tags: z.string().optional(),
});

type OpportunityFormValues = z.infer<typeof opportunitySchema>;

const CreateOpportunity = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [templateVideo, setTemplateVideo] = useState<File | null>(null);
  const [templateVideoUrl, setTemplateVideoUrl] = useState<string>('');
  const [productImages, setProductImages] = useState<File[]>([]);
  const [productImageUrls, setProductImageUrls] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showFunding, setShowFunding] = useState(false);
  const [fundingAmount, setFundingAmount] = useState(0);
  const [isFunding, setIsFunding] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const form = useForm<OpportunityFormValues>({
    resolver: zodResolver(opportunitySchema),
    defaultValues: {
      title: '',
      description: '',
      requirements: '',
      payment_rate: 5,
      total_budget: 1000,
      cap_per_creator: 100,
      sample_video_url: '',
      tags: '',
    },
  });
  const watchRate = form.watch('payment_rate');
  const watchBudget = form.watch('total_budget');
  const estimatedViews = Math.max(0, Math.floor(((watchBudget || 0) / Math.max(1, watchRate || 1)) * 1000));

  const addTag = () => {
    const tag = tagInput.trim();
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) { // 50MB limit
        toast({
          title: "File too large",
          description: "Template video must be less than 50MB",
          variant: "destructive",
        });
        return;
      }
      setTemplateVideo(file);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newFiles = Array.from(files);
      if (newFiles.some(file => file.size > 5 * 1024 * 1024)) { // 5MB limit per image
        toast({
          title: "File too large",
          description: "Product images must be less than 5MB each",
          variant: "destructive",
        });
        return;
      }
      setProductImages(prev => [...prev, ...newFiles]);
    }
  };

  const removeProductImage = (index: number) => {
    setProductImages(prev => prev.filter((_, i) => i !== index));
  };

  const uploadFiles = async () => {
    if (!user) return { videoUrl: '', imageUrls: [] };
    
    let videoUrl = '';
    const imageUrls: string[] = [];
    
    // Upload template video if exists
    if (templateVideo) {
      const videoFileName = `${user.id}/${Date.now()}-${templateVideo.name}`;
      const { data: videoData, error: videoError } = await supabase.storage
        .from('campaign-assets')
        .upload(videoFileName, templateVideo);
      
      if (videoError) {
        console.error('Error uploading template video:', videoError);
        throw videoError;
      }
      
      const { data: videoUrlData } = supabase.storage
        .from('campaign-assets')
        .getPublicUrl(videoFileName);
        
      videoUrl = videoUrlData.publicUrl;
      setTemplateVideoUrl(videoUrl);
    }
    
    // Upload product images if they exist
    for (let i = 0; i < productImages.length; i++) {
      const file = productImages[i];
      const fileName = `${user.id}/${Date.now()}-${file.name}`;
      
      const { data, error } = await supabase.storage
        .from('campaign-assets')
        .upload(fileName, file);
      
      if (error) {
        console.error('Error uploading product image:', error);
        continue;
      }
      
      const { data: urlData } = supabase.storage
        .from('campaign-assets')
        .getPublicUrl(fileName);
        
      imageUrls.push(urlData.publicUrl);
      
      // Update progress
      setUploadProgress(Math.round(((i + 1) / productImages.length) * 100));
    }
    
    setProductImageUrls(imageUrls);
    return { videoUrl, imageUrls };
  };

  const handleFundCampaign = async (opportunityId: string) => {
    if (!user?.email || fundingAmount <= 0) return;
    
    setIsFunding(true);
    try {
      const result = await initiateCampaignFunding(
        opportunityId,
        fundingAmount, // Send dollars from frontend
        user.email
      );
      
      if (result.success && result.payment_url) {
        // Redirect to Paystack payment page
        window.location.href = result.payment_url;
      } else {
        throw new Error(result.error || 'Failed to initiate payment');
      }
    } catch (error) {
      console.error('Error funding campaign:', error);
      toast({
        title: "Payment Error",
        description: "Failed to initiate payment. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsFunding(false);
    }
  };

  const onSubmit = async (data: OpportunityFormValues) => {
    if (!user) return;
    
    setIsSubmitting(true);
    try {
      // First upload any files
      const { videoUrl, imageUrls } = await uploadFiles();
      
      // Combine sample video URLs (either uploaded or external)
      const finalVideoUrl = videoUrl || data.sample_video_url || '';
      
      const newOpportunity = {
        title: data.title,
        brand: user.user_metadata?.name || user.email || 'Brand',
        brand_id: user.id,
        description: data.description,
        requirements: data.requirements,
        payment_rate: data.payment_rate,
        total_budget: data.total_budget,
        cap_per_creator: data.cap_per_creator,
        tags: tags,
        sample_video_url: finalVideoUrl,
        product_images: imageUrls,
        status: 'active' as const,
      };
      
      const createdOpportunity = await createOpportunity(newOpportunity);
      
      // Check if user wants to fund the campaign
      if (showFunding && fundingAmount > 0) {
        await handleFundCampaign(createdOpportunity.id);
      } else {
        toast({
          title: "Success!",
          description: "Your opportunity has been created.",
        });
        navigate(`/opportunities/${createdOpportunity.id}`);
      }
    } catch (error) {
      console.error('Error creating opportunity:', error);
      toast({
        title: "Error",
        description: "Failed to create opportunity. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
      setUploadProgress(0);
    }
  };

  return (
    <AuthRoute allowedRoles={['brand']}>
      <div className="min-h-screen flex flex-col">
        <Navbar />
        
        <main className="flex-grow py-8 px-4">
          <div className="container mx-auto max-w-3xl">
            <div className="mb-6">
              <Button 
                variant="ghost" 
                onClick={() => navigate('/dashboard')}
                className="mb-4"
              >
                <ChevronLeft className="mr-2 h-4 w-4" /> Back to Dashboard
              </Button>
              <h1 className="text-3xl font-bold">Create New Opportunity</h1>
              <p className="text-gray-600 mt-2">
                Define your campaign details for creators
              </p>
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle>Campaign Details</CardTitle>
                <CardDescription>
                  Fill in the details about your promotional opportunity
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Campaign Title</FormLabel>
                          <FormControl>
                            <Input placeholder="E.g., Promote our new fitness app" {...field} />
                          </FormControl>
                          <FormDescription>
                            Create a compelling title that attracts creators
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Campaign Description</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Describe your brand and the campaign's goals"
                              className="min-h-[120px]" 
                              {...field} 
                            />
                          </FormControl>
                          <FormDescription>
                            Provide context about your brand and what you want to achieve
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="requirements"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Content Requirements</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Describe what the creator should include in their content"
                              className="min-h-[120px]" 
                              {...field} 
                            />
                          </FormControl>
                          <FormDescription>
                            Specify key messages, do's and don'ts, and what would make a submission successful
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    {/* Payment details */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <FormField
                        control={form.control}
                        name="payment_rate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Payment Rate (per 1,000 views)</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 h-4 w-4" />
                                <Input 
                                  type="number" 
                                  className="pl-8" 
                                  min={1} 
                                  step={0.1} 
                                  {...field} 
                                  onChange={(e) => {
                                    const value = parseFloat(e.target.value);
                                    if (value < 1) {
                                      e.target.value = '1';
                                      field.onChange(e);
                                    } else {
                                      field.onChange(e);
                                    }
                                  }}
                                />
                              </div>
                            </FormControl>
                            <FormDescription>
                              Minimum $1 per 1K views
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="total_budget"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Total Budget</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 h-4 w-4" />
                                <Input type="number" className="pl-8" {...field} />
                              </div>
                            </FormControl>
                            <FormDescription>
                              Total amount allocated for the campaign
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="cap_per_creator"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Maximum Per Creator</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 h-4 w-4" />
                                <Input type="number" className="pl-8" {...field} />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Estimated reach */}
                    <div className="rounded-md border p-4 bg-gray-50">
                      <div className="text-sm text-gray-600">Estimated reach</div>
                      <div className="text-2xl font-semibold">{estimatedViews.toLocaleString()} views</div>
                      <div className="text-xs text-gray-500 mt-1">Based on payment rate and total budget</div>
                    </div>
                    
                    {/* Template video upload */}
                    <div>
                      <FormLabel>Template Video (Optional)</FormLabel>
                      <div className="mt-2">
                        <div className="flex items-center justify-center w-full">
                          <label
                            htmlFor="video-upload"
                            className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100"
                          >
                            {templateVideo ? (
                              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <p className="mb-2 text-sm text-gray-500">
                                  <span className="font-semibold">{templateVideo.name}</span>
                                </p>
                                <p className="text-xs text-gray-500">
                                  {(templateVideo.size / (1024 * 1024)).toFixed(2)} MB
                                </p>
                                <Button 
                                  type="button" 
                                  variant="ghost" 
                                  size="sm" 
                                  className="mt-2"
                                  onClick={() => setTemplateVideo(null)}
                                >
                                  Remove
                                </Button>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <Upload className="w-8 h-8 mb-2 text-gray-500" />
                                <p className="mb-2 text-sm text-gray-500">
                                  <span className="font-semibold">Click to upload</span> or drag and drop
                                </p>
                                <p className="text-xs text-gray-500">
                                  MP4, MOV, or other video formats (MAX. 50MB)
                                </p>
                              </div>
                            )}
                            <input
                              id="video-upload"
                              type="file"
                              className="hidden"
                              accept="video/*"
                              onChange={handleVideoUpload}
                            />
                          </label>
                        </div>
                        <p className="text-sm text-gray-500 mt-2">
                          Upload a template video to show creators what you're looking for
                        </p>
                      </div>
                    </div>
                    
                    {/* Alternative video URL */}
                    <FormField
                      control={form.control}
                      name="sample_video_url"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Sample Video URL (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="https://www.example.com/video" {...field} />
                          </FormControl>
                          <FormDescription>
                            Link to an example of the content you're looking for (if not uploading directly)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    {/* Product photos upload */}
                    <div>
                      <FormLabel>Product Photos (Optional)</FormLabel>
                      <div className="mt-2">
                        <div className="flex flex-wrap gap-4">
                          {productImages.map((image, index) => (
                            <div key={index} className="relative">
                              <div className="w-24 h-24 border rounded-lg flex items-center justify-center bg-gray-50 overflow-hidden">
                                <img 
                                  src={URL.createObjectURL(image)} 
                                  alt={`Product ${index + 1}`} 
                                  className="max-w-full max-h-full object-contain" 
                                />
                              </div>
                              <button
                                type="button"
                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"
                                onClick={() => removeProductImage(index)}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                          
                          <label
                            htmlFor="image-upload"
                            className="w-24 h-24 border-2 border-gray-300 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer bg-gray-50 hover:bg-gray-100"
                          >
                            <Upload className="w-6 h-6 text-gray-500 mb-1" />
                            <span className="text-xs text-gray-500">Add Photos</span>
                            <input
                              id="image-upload"
                              type="file"
                              className="hidden"
                              accept="image/*"
                              multiple
                              onChange={handleImageUpload}
                            />
                          </label>
                        </div>
                        <p className="text-sm text-gray-500 mt-2">
                          Upload product photos for creators to reference (Max 5MB each)
                        </p>
                      </div>
                    </div>
                    
                    {/* Tags */}
                    <div>
                      <FormLabel>Tags</FormLabel>
                      <div className="flex items-center space-x-2 mb-2">
                        <div className="relative flex-grow">
                          <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 h-4 w-4" />
                          <Input
                            placeholder="Add a tag (e.g., Beauty, Fitness)"
                            className="pl-8"
                            value={tagInput}
                            onChange={(e) => setTagInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addTag();
                              }
                            }}
                          />
                        </div>
                        <Button type="button" onClick={addTag} size="sm">
                          <PlusCircle className="h-4 w-4 mr-1" /> Add
                        </Button>
                      </div>
                      
                      <div className="flex flex-wrap gap-2 mt-2">
                        {tags.map((tag, index) => (
                          <Badge key={index} variant="secondary" className="px-3 py-1">
                            {tag}
                            <button
                              type="button"
                              onClick={() => removeTag(tag)}
                              className="ml-2 text-gray-400 hover:text-gray-600"
                            >
                              ×
                            </button>
                          </Badge>
                        ))}
                      </div>
                      {tags.length === 0 && (
                        <p className="text-sm text-gray-500 mt-1">
                          Add tags to help creators find your opportunity
                        </p>
                      )}
                    </div>
                    
                    {/* Campaign Funding Section */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <CreditCard className="h-5 w-5" />
                          Fund Your Campaign
                        </CardTitle>
                        <CardDescription>
                          Add funds to your campaign budget to start paying creators
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex items-center justify-between p-4 border rounded-lg">
                          <div>
                            <p className="font-medium">Fund this campaign now?</p>
                            <p className="text-sm text-muted-foreground">
                              You can add funds to your campaign immediately after creation
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant={showFunding ? "default" : "outline"}
                            onClick={() => setShowFunding(!showFunding)}
                          >
                            {showFunding ? "Yes, Fund Now" : "Fund Later"}
                          </Button>
                        </div>
                        
                        {showFunding && (
                          <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                            <div>
                              <label className="block text-sm font-medium mb-2">
                                Funding Amount ($)
                              </label>
                              <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 h-4 w-4" />
                                <Input
                                  type="number"
                                  placeholder="Enter amount to fund"
                                  className="pl-8"
                                  value={fundingAmount}
                                  onChange={(e) => setFundingAmount(parseFloat(e.target.value) || 0)}
                                  min={1}
                                />
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">
                                Minimum funding amount: $1. This will be added to your campaign's current budget.
                              </p>
                            </div>
                            
                            <div className="bg-blue-50 p-3 rounded-lg">
                              <p className="text-sm text-blue-800">
                                <strong>Total Budget:</strong> ${form.watch('total_budget')} + 
                                <strong> Funding:</strong> ${fundingAmount} = 
                                <strong> Available:</strong> ${(form.watch('total_budget') || 0) + fundingAmount}
                              </p>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                    
                    {/* Submit button */}
                    <div className="pt-4">
                      <Button type="submit" className="w-full" disabled={isSubmitting || isFunding}>
                        {isSubmitting ? (uploadProgress > 0 ? `Uploading... ${uploadProgress}%` : 'Creating...') : 
                         isFunding ? 'Processing Payment...' :
                         showFunding && fundingAmount > 0 ? `Create & Fund Campaign ($${fundingAmount})` : 'Create Opportunity'}
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>
        </main>
        
        <Footer />
      </div>
    </AuthRoute>
  );
};

export default CreateOpportunity;
