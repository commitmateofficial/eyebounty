
import React from 'react';
import { LightbulbIcon, PlusCircle, CheckCircle2, BarChart2 } from 'lucide-react';

const HowItWorks = () => {
  const steps = [
    {
      icon: <LightbulbIcon className="h-10 w-10 text-brand-600" />,
      title: 'Brands Create Opportunities',
      description: 'Brands specify requirements, budget, and set a payment rate per 1,000 views.',
      color: 'bg-brand-50'
    },
    {
      icon: <PlusCircle className="h-10 w-10 text-blue-600" />,
      title: 'Creators Apply',
      description: 'Content creators browse and apply by submitting their content ideas or links.',
      color: 'bg-blue-50'
    },
    {
      icon: <CheckCircle2 className="h-10 w-10 text-green-600" />,
      title: 'Brands Approve Content',
      description: 'Brands review and approve submissions that meet their requirements.',
      color: 'bg-green-50'
    },
    {
      icon: <BarChart2 className="h-10 w-10 text-amber-600" />,
      title: 'Track & Earn',
      description: 'Real-time analytics track views, and creators get paid based on performance.',
      color: 'bg-amber-50'
    }
  ];

  return (
    <section className="py-20 px-4 bg-white" id="how-it-works">
      <div className="container mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">How EyeBounty Works</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            A simple, transparent process that benefits both brands and creators
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <div 
              key={index} 
              className="flex flex-col items-center text-center p-6 rounded-lg border hover:shadow-md transition-shadow"
            >
              <div className={`mb-6 p-4 rounded-full ${step.color}`}>
                {step.icon}
              </div>
              <h3 className="text-xl font-semibold mb-3">{step.title}</h3>
              <p className="text-gray-600">{step.description}</p>
              
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute right-0 top-1/2 transform -translate-y-1/2 translate-x-1/2">
                  <svg className="h-8 w-8 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
