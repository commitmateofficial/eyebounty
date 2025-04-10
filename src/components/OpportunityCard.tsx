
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
import { Eye, DollarSign, Users } from 'lucide-react';
import { Opportunity } from '@/types/database.types';

export interface OpportunityProps extends Opportunity {
  paymentRate: number;
  totalBudget: number;
  capPerCreator: number;
  createdAt: string;
}

const OpportunityCard: React.FC<OpportunityProps | Opportunity> = (props) => {
  // Handle both formats of props (from database or already formatted)
  const id = props.id;
  const title = props.title;
  const brand = props.brand;
  const description = props.description;
  const paymentRate = 'paymentRate' in props ? props.paymentRate : props.payment_rate;
  const totalBudget = 'totalBudget' in props ? props.totalBudget : props.total_budget;
  const capPerCreator = 'capPerCreator' in props ? props.capPerCreator : props.cap_per_creator;
  const tags = props.tags;
  const createdAt = 'createdAt' in props ? props.createdAt : props.created_at;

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
      <CardContent className="flex-grow">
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
        <div className="flex flex-wrap gap-2 mt-2">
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
        <Link to={`/opportunities/${id}`}>
          <Button size="sm">
            <Eye className="mr-2 h-4 w-4" />
            View Details
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
};

export default OpportunityCard;
