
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
      // Prefer active opportunities; if none, fallback to latest available campaigns
      const active = allOpportunities.filter(opp => opp.status === 'active');
      const pool = active.length > 0 ? active : allOpportunities;
      return pool
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 4);
    },
  });
  
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow">
        <HeroSection />
        
        {/* Outcomes & Trust */}
        <section className="py-12 px-4 bg-gray-50">
          <div className="container mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-lg border bg-white">
                <p className="text-sm text-gray-500">Avg CPCV ($/1k views)</p>
                <p className="text-2xl font-bold">$4.20</p>
              </div>
              <div className="p-4 rounded-lg border bg-white">
                <p className="text-sm text-gray-500">Time to first creator</p>
                <p className="text-2xl font-bold"><span className="align-middle">24h</span></p>
              </div>
              <div className="p-4 rounded-lg border bg-white">
                <p className="text-sm text-gray-500">Creator earnings (per 1k)</p>
                <p className="text-2xl font-bold">$5.00</p>
              </div>
              <div className="p-4 rounded-lg border bg-white">
                <p className="text-sm text-gray-500">Lower CAC vs. paid social</p>
                <p className="text-2xl font-bold">45%</p>
              </div>
            </div>
            <div className="mt-6 text-center text-gray-500 text-sm">
              Backed by recent campaigns. Results vary by industry.
            </div>
          </div>
        </section>
        
        <HowItWorks />
        
        {/* ROI & Earnings Estimators */}
        <section className="py-16 px-4 bg-white">
          <div className="container mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-6 rounded-lg border">
              <h3 className="text-xl font-semibold mb-2">ROI Calculator (Brands)</h3>
              <p className="text-sm text-gray-600 mb-4">Estimate cost and reach</p>
              <EstimatorBrand />
            </div>
            <div className="p-6 rounded-lg border">
              <h3 className="text-xl font-semibold mb-2">Earnings Estimator (Creators)</h3>
              <p className="text-sm text-gray-600 mb-4">Estimate earnings per 1,000 views</p>
              <EstimatorCreator />
            </div>
          </div>
        </section>
        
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

const EstimatorBrand = () => {
  const [rate, setRate] = useState<number>(5);
  const [budget, setBudget] = useState<number>(1000);
  const estimatedViews = rate > 0 ? Math.floor((budget / rate) * 1000) : 0;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-sm text-gray-600">Payment rate ($ / 1k views)</label>
          <input
            type="number"
            value={rate}
            min={1}
            step={0.1}
            onChange={(e) => setRate(parseFloat(e.target.value || '0'))}
            className="mt-1 w-full border rounded px-3 py-2"
          />
        </div>
        <div>
          <label className="text-sm text-gray-600">Budget ($)</label>
          <input
            type="number"
            value={budget}
            min={1}
            step={1}
            onChange={(e) => setBudget(parseFloat(e.target.value || '0'))}
            className="mt-1 w-full border rounded px-3 py-2"
          />
        </div>
      </div>
      <div className="text-sm text-gray-700">Estimated reach</div>
      <div className="text-2xl font-semibold">{estimatedViews.toLocaleString()} views</div>
    </div>
  );
};

const EstimatorCreator = () => {
  const [rate, setRate] = useState<number>(5);
  const [views, setViews] = useState<number>(10000);
  const earnings = rate * (views / 1000);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-sm text-gray-600">Payment rate ($ / 1k views)</label>
          <input
            type="number"
            value={rate}
            min={1}
            step={0.1}
            onChange={(e) => setRate(parseFloat(e.target.value || '0'))}
            className="mt-1 w-full border rounded px-3 py-2"
          />
        </div>
        <div>
          <label className="text-sm text-gray-600">Expected views</label>
          <input
            type="number"
            value={views}
            min={0}
            step={100}
            onChange={(e) => setViews(parseFloat(e.target.value || '0'))}
            className="mt-1 w-full border rounded px-3 py-2"
          />
        </div>
      </div>
      <div className="text-sm text-gray-700">Estimated earnings</div>
      <div className="text-2xl font-semibold">${earnings.toFixed(2)}</div>
    </div>
  );
};

export default Index;
