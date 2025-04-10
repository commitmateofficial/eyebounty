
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
import { ChevronLeft, PlusCircle, DollarSign, Tag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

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

  const onSubmit = async (data: OpportunityFormValues) => {
    if (!user) return;
    
    setIsSubmitting(true);
    try {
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
        sample_video_url: data.sample_video_url || undefined,
        status: 'active' as const,
      };
      
      const createdOpportunity = await createOpportunity(newOpportunity);
      
      toast({
        title: "Success!",
        description: "Your opportunity has been created.",
      });
      
      navigate(`/opportunities/${createdOpportunity.id}`);
    } catch (error) {
      console.error('Error creating opportunity:', error);
      toast({
        title: "Error",
        description: "Failed to create opportunity. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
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
                                <Input type="number" className="pl-8" {...field} />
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
                            <FormDescription>
                              Maximum a creator can earn
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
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
                            Link to an example of the content you're looking for
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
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
                    
                    <div className="pt-4">
                      <Button type="submit" className="w-full" disabled={isSubmitting}>
                        {isSubmitting ? 'Creating...' : 'Create Opportunity'}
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
