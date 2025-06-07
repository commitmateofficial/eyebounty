
import React, { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import HeroSection from '@/components/HeroSection';
import HowItWorks from '@/components/HowItWorks';
import FeaturesSection from '@/components/FeaturesSection';
import TestimonialsSection from '@/components/TestimonialsSection';
import CtaSection from '@/components/CtaSection';
import OpportunityCard from '@/components/OpportunityCard';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { fetchOpportunities } from '@/services/opportunityService';
import { Opportunity } from '@/types/database.types';
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';

const Index = () => {
  const { data: opportunities, isLoading, error } = useQuery({
    queryKey: ['opportunities', 'featured'],
    queryFn: async () => {
      const allOpportunities = await fetchOpportunities();
      // Filter for active opportunities, sort by creation date (newest first), and get the first 4
      return allOpportunities
        .filter(opp => opp.status === 'active')
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 4);
    },
  });
  
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow">
        <HeroSection />
        
        <HowItWorks />
        
        <section className="py-20 px-4 bg-white">
          <div className="container mx-auto">
            <div className="flex justify-between items-center mb-12">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold mb-4">Featured Opportunities</h2>
                <p className="text-xl text-gray-600">
                  Browse our latest brand collaborations
                </p>
              </div>
              <Link to="/opportunities">
                <Button variant="outline" className="hidden md:flex items-center gap-2">
                  View All
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
            
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="border rounded-lg p-6">
                    <Skeleton className="h-6 w-3/4 mb-4" />
                    <Skeleton className="h-4 w-1/2 mb-2" />
                    <Skeleton className="h-24 w-full mb-4" />
                    <Skeleton className="h-8 w-28 mt-4" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <p className="text-red-500">Failed to load opportunities. Please try again later.</p>
              </div>
            ) : opportunities && opportunities.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {opportunities.map((opportunity) => (
                  <OpportunityCard 
                    key={opportunity.id} 
                    id={opportunity.id}
                    title={opportunity.title}
                    brand={opportunity.brand}
                    description={opportunity.description}
                    paymentRate={opportunity.payment_rate}
                    totalBudget={opportunity.total_budget}
                    capPerCreator={opportunity.cap_per_creator}
                    createdAt={opportunity.created_at}
                    tags={opportunity.tags}
                    brand_id={opportunity.brand_id}
                    requirements={opportunity.requirements}
                    status={opportunity.status}
                    sample_video_url={opportunity.sample_video_url}
                    product_images={opportunity.product_images}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-500">No active opportunities available at the moment.</p>
                <Link to="/create-opportunity" className="mt-4 inline-block">
                  <Button>Create an Opportunity</Button>
                </Link>
              </div>
            )}
            
            <div className="mt-12 text-center md:hidden">
              <Link to="/opportunities">
                <Button variant="outline" className="items-center gap-2">
                  View All Opportunities
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
        
        <FeaturesSection />
        
        <TestimonialsSection />
        
        <CtaSection />
      </main>
      
      <Footer />
    </div>
  );
};

export default Index;
