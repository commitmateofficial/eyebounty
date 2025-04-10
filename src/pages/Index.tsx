
import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import HeroSection from '@/components/HeroSection';
import HowItWorks from '@/components/HowItWorks';
import FeaturesSection from '@/components/FeaturesSection';
import TestimonialsSection from '@/components/TestimonialsSection';
import CtaSection from '@/components/CtaSection';
import { mockOpportunities } from '@/data/mockOpportunities';
import OpportunityCard from '@/components/OpportunityCard';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const Index = () => {
  const featuredOpportunities = mockOpportunities.slice(0, 3);
  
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
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {featuredOpportunities.map((opportunity) => (
                <OpportunityCard key={opportunity.id} {...opportunity} />
              ))}
            </div>
            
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
