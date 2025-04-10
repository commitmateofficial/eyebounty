
import React from 'react';
import { 
  TrendingUp, 
  Shield, 
  Zap, 
  DollarSign, 
  Users, 
  BarChart2, 
} from 'lucide-react';

const FeaturesSection = () => {
  const features = [
    {
      icon: <TrendingUp className="h-6 w-6 text-brand-600" />,
      title: 'Performance Based',
      description: 'Pay only for real views and engagement, not for empty promises.'
    },
    {
      icon: <Shield className="h-6 w-6 text-brand-600" />,
      title: 'Quality Control',
      description: 'Brands approve all content before it goes live to ensure brand alignment.'
    },
    {
      icon: <Zap className="h-6 w-6 text-brand-600" />,
      title: 'Fast Implementation',
      description: 'Get your campaigns running quickly with our streamlined process.'
    },
    {
      icon: <DollarSign className="h-6 w-6 text-brand-600" />,
      title: 'Budget Control',
      description: 'Set maximum budgets per campaign and per creator.'
    },
    {
      icon: <Users className="h-6 w-6 text-brand-600" />,
      title: 'Creator Diversity',
      description: 'Access a diverse pool of creators across various niches and platforms.'
    },
    {
      icon: <BarChart2 className="h-6 w-6 text-brand-600" />,
      title: 'Real-time Analytics',
      description: 'Track performance metrics in real-time to optimize your campaigns.'
    }
  ];

  return (
    <section className="py-20 px-4 bg-gray-50">
      <div className="container mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Why Choose EyeBounty</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Our platform offers unique advantages for both brands and creators
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div 
              key={index} 
              className="bg-white p-6 rounded-lg border hover:shadow-md transition-shadow"
            >
              <div className="mb-4 inline-block p-3 rounded-lg bg-gray-50">
                {feature.icon}
              </div>
              <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
              <p className="text-gray-600">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
