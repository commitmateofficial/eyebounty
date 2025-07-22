
import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, DollarSign, Users, Edit, CheckCircle, Clock } from 'lucide-react';
import { Opportunity } from '@/types/database.types';
import { useAuth } from '@/context/AuthContext';
import VideoPlayer from './VideoPlayer';
import { useQuery } from '@tanstack/react-query';
import { fetchApplicationsByOpportunity } from '@/services/opportunityService';

// Update the OpportunityProps to be more flexible and extend Opportunity
export interface OpportunityProps extends Partial<Opportunity> {
  id: string;
  title: string;
  brand: string;
  description: string;
  paymentRate?: number;
  totalBudget?: number;
  capPerCreator?: number;
  createdAt?: string;
  tags: string[];
  payment_rate?: number;
  total_budget?: number;
  cap_per_creator?: number;
  created_at?: string;
  brand_id?: string;
  requirements?: string;
  status?: 'active' | 'closed' | 'draft' | 'ended';
  sample_video_url?: string;
  product_images?: string[];
}

const OpportunityCard: React.FC<OpportunityProps> = (props) => {
  const { userRole, user } = useAuth();
  // Handle both formats of props (from database or already formatted)
  const id = props.id;
  const title = props.title;
  const brand = props.brand;
  const description = props.description;
  const paymentRate = props.paymentRate || props.payment_rate || 0;
  const totalBudget = props.totalBudget || props.total_budget || 0;
  const capPerCreator = props.capPerCreator || props.cap_per_creator || 0;
  const tags = props.tags || [];
  const createdAt = props.createdAt || props.created_at || new Date().toISOString();
  const brandId = props.brand_id || '';
  const videoUrl = props.sample_video_url;
  const productImages = props.product_images || [];
  
  // Check if the current user is the owner of this opportunity
  const isOwner = userRole === 'brand' && user?.id === brandId;
  const hasMedia = !!videoUrl || (productImages && productImages.length > 0);

  // Fetch applications for this opportunity if user is the owner
  const { data: applications } = useQuery({
    queryKey: ['applications', id],
    queryFn: () => fetchApplicationsByOpportunity(id),
    enabled: !!isOwner
  });

  // Count applications by status if available
  const pendingApplications = applications?.filter(app => app.status === 'pending')?.length || 0;
  const approvedApplications = applications?.filter(app => app.status === 'approved')?.length || 0;

  return (
    <Card className="h-full flex flex-col hover:shadow-md transition-shadow duration-200">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl">{title}</CardTitle>
            <CardDescription className="mt-1">By {brand}</CardDescription>
          </div>
          <Badge variant="outline" className="bg-brand-50 text-brand-800 border-brand-200">
            ${paymentRate}/1k views
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="flex-grow flex flex-col gap-4">
        {hasMedia && videoUrl && (
          <div className="max-h-[120px] overflow-hidden">
            <VideoPlayer 
              src={videoUrl} 
              className="rounded-lg" 
              height={120}
              autoplay={false}
              muted={true}
              compact={true}
            />
          </div>
        )}
        
        <p className="text-gray-600 mb-4 line-clamp-3">{description}</p>
        <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
          <div className="flex items-center gap-1">
            <DollarSign className="h-4 w-4" />
            <span>Budget: ${totalBudget}</span>
          </div>
          <div className="flex items-center gap-1">
            <Users className="h-4 w-4" />
            <span>Cap: ${capPerCreator}/creator</span>
          </div>
        </div>
        
        {isOwner && applications && applications.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2 mb-2">
            <div className="flex items-center gap-1 bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs">
              <Clock className="h-3 w-3" />
              <span>{pendingApplications} pending</span>
            </div>
            <div className="flex items-center gap-1 bg-green-50 text-green-600 px-2 py-1 rounded text-xs">
              <CheckCircle className="h-3 w-3" />
              <span>{approvedApplications} approved</span>
            </div>
          </div>
        )}
        
        <div className="flex flex-wrap gap-2 mt-auto">
          {tags.map((tag, index) => (
            <Badge key={index} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      </CardContent>
      
      <CardFooter className="border-t pt-4 flex justify-between items-center">
        <span className="text-sm text-gray-500">
          Posted: {new Date(createdAt).toLocaleDateString()}
        </span>
        <div className="flex gap-2">
          {isOwner && (
            <Link to={`/edit-opportunity/${id}`}>
              <Button size="sm" variant="outline">
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </Button>
            </Link>
          )}
          <Link to={`/opportunities/${id}`}>
            <Button size="sm">
              <Eye className="mr-2 h-4 w-4" />
              View Details
            </Button>
          </Link>
        </div>
      </CardFooter>
    </Card>
  );
};

export default OpportunityCard;
