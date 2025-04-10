
import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import HowItWorksSection from '@/components/HowItWorks';
import { Button } from "@/components/ui/button";
import { Link } from 'react-router-dom';
import { 
  LightbulbIcon, 
  PlusCircle, 
  CheckCircle2, 
  BarChart2, 
  ChevronRight,
  ShieldCheck,
  Clock,
  CreditCard,
  PieChart,
  Users,
  MessageSquare
} from 'lucide-react';

const HowItWorksPage = () => {
  const brandProcess = [
    {
      title: 'Sign Up',
      description: 'Create an account as a brand and complete your profile.',
      icon: <Users className="h-6 w-6 text-brand-600" />
    },
    {
      title: 'Create Opportunity',
      description: 'Define your campaign requirements, budget, and payment rate.',
      icon: <LightbulbIcon className="h-6 w-6 text-brand-600" />
    },
    {
      title: 'Review Applications',
      description: 'Review content submissions from creators and approve the best matches.',
      icon: <CheckCircle2 className="h-6 w-6 text-brand-600" />
    },
    {
      title: 'Monitor Performance',
      description: 'Track real-time analytics and optimize your campaigns.',
      icon: <BarChart2 className="h-6 w-6 text-brand-600" />
    }
  ];

  const creatorProcess = [
    {
      title: 'Sign Up',
      description: 'Create an account as a creator and showcase your expertise.',
      icon: <Users className="h-6 w-6 text-brand-600" />
    },
    {
      title: 'Browse Opportunities',
      description: 'Find brand campaigns that match your content style.',
      icon: <PlusCircle className="h-6 w-6 text-brand-600" />
    },
    {
      title: 'Submit Content',
      description: 'Create and submit your content based on brand requirements.',
      icon: <MessageSquare className="h-6 w-6 text-brand-600" />
    },
    {
      title: 'Get Paid',
      description: 'Earn based on your content\'s performance with transparent tracking.',
      icon: <CreditCard className="h-6 w-6 text-brand-600" />
    }
  ];

  const faq = [
    {
      question: 'How does the payment system work?',
      answer: 'Creators are paid based on the number of views their content receives. The brand sets a rate per 1,000 views, and our system tracks views in real-time. Payments are processed once verified view counts reach the threshold specified by the brand.'
    },
    {
      question: 'What content formats are supported?',
      answer: 'EyeBounty primarily supports video content from platforms like TikTok, Instagram Reels, and YouTube Shorts. Creators submit links to their content, and our system tracks performance metrics across these platforms.'
    },
    {
      question: 'How do brands set their budgets?',
      answer: 'Brands specify their total campaign budget and can set a maximum payment cap per creator. This allows for multiple creators to participate while maintaining budget control. The platform will stop counting new views for payment once a budget cap is reached.'
    },
    {
      question: 'How long does the approval process take?',
      answer: 'Brands typically review creator submissions within 2-3 business days. Once approved, creators can publish their content and begin earning based on performance. The EyeBounty system notifies creators when their submissions are approved or declined.'
    },
    {
      question: 'Can creators apply to multiple opportunities?',
      answer: 'Yes, creators can apply to as many opportunities as they want. There\'s no limit to the number of active campaigns a creator can participate in, allowing for multiple revenue streams.'
    }
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow">
        <div className="bg-gray-50 py-12 px-4">
          <div className="container mx-auto text-center">
            <h1 className="text-3xl md:text-4xl font-bold mb-4">How EyeBounty Works</h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
              EyeBounty connects brands with creators through a simple, transparent, and performance-based process
            </p>
            <div className="flex justify-center gap-4">
              <Link to="/register">
                <Button size="lg" className="gap-2">
                  Get Started Now
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
        
        <HowItWorksSection />
        
        <section className="py-16 px-4 bg-white">
          <div className="container mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">For Brands</h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                How to create and manage successful campaigns
              </p>
            </div>
            
            <div className="max-w-4xl mx-auto">
              <div className="space-y-8">
                {brandProcess.map((step, index) => (
                  <div key={index} className="flex gap-6">
                    <div className="flex-shrink-0 w-12 h-12 flex items-center justify-center rounded-full bg-brand-50 text-brand-600">
                      {index + 1}
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold mb-2 flex items-center gap-2">
                        {step.title}
                        {step.icon}
                      </h3>
                      <p className="text-gray-600">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="mt-10 text-center">
                <Link to="/register?type=brand">
                  <Button size="lg">Sign Up as a Brand</Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
        
        <section className="py-16 px-4 bg-gray-50">
          <div className="container mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">For Creators</h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                How to find opportunities and get paid for your content
              </p>
            </div>
            
            <div className="max-w-4xl mx-auto">
              <div className="space-y-8">
                {creatorProcess.map((step, index) => (
                  <div key={index} className="flex gap-6">
                    <div className="flex-shrink-0 w-12 h-12 flex items-center justify-center rounded-full bg-brand-50 text-brand-600">
                      {index + 1}
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold mb-2 flex items-center gap-2">
                        {step.title}
                        {step.icon}
                      </h3>
                      <p className="text-gray-600">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="mt-10 text-center">
                <Link to="/register?type=creator">
                  <Button size="lg">Sign Up as a Creator</Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
        
        <section className="py-16 px-4 bg-white">
          <div className="container mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Frequently Asked Questions</h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Find answers to common questions about EyeBounty
              </p>
            </div>
            
            <div className="max-w-4xl mx-auto">
              <div className="space-y-8">
                {faq.map((item, index) => (
                  <div key={index} className="border rounded-lg p-6 hover:shadow-md transition-shadow">
                    <h3 className="text-xl font-semibold mb-3">{item.question}</h3>
                    <p className="text-gray-600">{item.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
      
      <Footer />
    </div>
  );
};

export default HowItWorksPage;
