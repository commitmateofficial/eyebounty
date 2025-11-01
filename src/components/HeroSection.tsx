
import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronRight, BarChart, DollarSign } from 'lucide-react';
import youtubeImg from '@/assets/youtube.png';
import tiktokImg from '@/assets/tik-tok.png';

const HeroSection = () => {
  return (
    <div className="relative overflow-hidden bg-white">
      <div className="absolute inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-50 to-violet-50 opacity-70" />
        <div className="absolute top-10 right-0 w-1/3 h-1/3 bg-gradient-to-br from-brand-300/30 to-purple-300/30 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-1/3 h-1/3 bg-gradient-to-tr from-violet-300/30 to-brand-300/30 rounded-full blur-3xl" />
      </div>
      
      <div className="relative z-10 px-4 py-20 md:py-32 container mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8 animate-fade-in">
            <div>
              <div className="flex justify-center lg:justify-start gap-6 mb-6">
                <img src={youtubeImg} alt="YouTube" className="h-16 w-16 object-contain" />
                <img src={tiktokImg} alt="TikTok" className="h-16 w-16 object-contain" />
              </div>
              <h1 className="mb-6 text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight">
                Connect Brands with <span className="text-brand-600">Creators</span> that Drive Results
              </h1>
              <HeroRoleSwitcher />
            </div>
            
            {/* Role-based CTA renders below via HeroRoleSwitcher; remove redundant static CTAs */}
            
            <div className="flex flex-wrap gap-8 pt-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-full bg-green-100">
                  <BarChart className="h-5 w-5 text-green-600" />
                </div>
                <span className="text-gray-700">Pay per 1,000 views</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-full bg-red-100">
                  <img src={youtubeImg} alt="YouTube" className="h-5 w-5 object-contain" />
                </div>
                <span className="text-gray-700">YouTube Integration</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-full bg-black bg-opacity-10">
                  <img src={tiktokImg} alt="TikTok" className="h-5 w-5 object-contain" />
                </div>
                <span className="text-gray-700">TikTok Integration</span>
              </div>
            </div>
          </div>
          
          <div className="lg:flex justify-end hidden">
            <div className="relative bg-white shadow-xl rounded-xl overflow-hidden max-w-md p-1">
              <div className="bg-white rounded-lg overflow-hidden border">
                <div className="bg-gray-50 p-4 border-b">
                  <div className="h-8 flex items-center">
                    <div className="w-3 h-3 rounded-full bg-red-400 mr-2"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-400 mr-2"></div>
                    <div className="w-3 h-3 rounded-full bg-green-400 mr-2"></div>
                    <div className="ml-2 text-sm text-gray-500">www.eyebounty.com/opportunities</div>
                  </div>
                </div>
                <div className="p-4">
                  <div className="mb-4 pb-3 border-b">
                    <div className="font-medium text-lg mb-1">Summer Fashion Campaign</div>
                    <div className="text-sm text-gray-500">by Trendy Styles Co.</div>
                    <div className="mt-2 flex gap-2">
                      <Badge className="bg-brand-100 text-brand-800 border-none text-xs">$5/1k views</Badge>
                      <Badge className="bg-gray-100 text-gray-800 border-none text-xs">Fashion</Badge>
                    </div>
                  </div>
                  <div className="text-sm text-gray-600 mb-4">
                    Create a video showcasing our summer collection with your unique style. 
                    Authentic reviews appreciated!
                  </div>
                  <div className="text-sm text-gray-500 mb-3">
                    <div className="flex gap-2 mb-1">
                      <span className="font-medium">Total Budget:</span>
                      <span>$10,000</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="font-medium">Max Per Creator:</span>
                      <span>$500</span>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <Button size="sm">Apply Now</Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeroSection;

const HeroRoleSwitcher = () => {
  const [role, setRole] = React.useState<'brand' | 'creator'>('brand');
  const subcopy = role === 'brand'
    ? 'Acquire customers with pay-per-1k-views campaigns that scale. Transparent performance, zero fluff.'
    : 'Monetize your short-form content. Get paid per 1,000 views, tracked automatically.';
  const primaryCta = role === 'brand' ? (
    <Link to="/create-opportunity">
      <Button size="lg" className="gap-2">
        Create a Campaign
        <ChevronRight className="h-4 w-4" />
      </Button>
    </Link>
  ) : (
    <Link to="/opportunities">
      <Button size="lg" className="gap-2">
        Find Opportunities
        <ChevronRight className="h-4 w-4" />
      </Button>
    </Link>
  );

  return (
    <div className="space-y-5">
      <div className="inline-flex items-center rounded-full border p-1 bg-white shadow-sm">
        <button
          onClick={() => setRole('brand')}
          className={`px-4 py-1 text-sm rounded-full ${role === 'brand' ? 'bg-brand-600 text-white' : 'text-gray-700'}`}
        >
          I'm a Brand
        </button>
        <button
          onClick={() => setRole('creator')}
          className={`px-4 py-1 text-sm rounded-full ${role === 'creator' ? 'bg-brand-600 text-white' : 'text-gray-700'}`}
        >
          I'm a Creator
        </button>
      </div>
      <p className="text-xl md:text-2xl text-gray-600">{subcopy}</p>
      <div className="flex flex-col sm:flex-row gap-4">
        {primaryCta}
        <Link to="/how-it-works">
          <Button size="lg" variant="outline">Learn How It Works</Button>
        </Link>
      </div>
    </div>
  );
};
