
import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { ExternalLink } from 'lucide-react';

const CtaSection = () => {
  return (
    <section className="py-20 px-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-brand-900 to-violet-900" />
      
      <div className="absolute inset-0">
        <div className="absolute top-0 left-0 w-1/3 h-1/3 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-1/3 h-1/3 bg-white/5 rounded-full blur-3xl" />
      </div>
      
      <div className="container mx-auto relative z-10">
        <div className="max-w-3xl mx-auto text-center text-white">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Ready to Revolutionize Your Content Marketing?
          </h2>
          <p className="text-xl mb-8 text-white/80">
            Join thousands of brands and creators already using EyeBounty to create performance-based advertising campaigns.
          </p>
          
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link to="/register">
              <Button size="lg" className="bg-white text-brand-900 hover:bg-white/90 w-full sm:w-auto">
                Sign Up for Free
              </Button>
            </Link>
            <Link to="/demo">
              <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10 w-full sm:w-auto">
                Request a Demo
                <ExternalLink className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
          
          <p className="mt-6 text-sm text-white/60">
            No credit card required. Get started in minutes.
          </p>
        </div>
      </div>
    </section>
  );
};

export default CtaSection;
