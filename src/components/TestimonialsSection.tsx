
import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface Testimonial {
  content: string;
  author: string;
  role: string;
  company: string;
  avatar: string;
  type: 'brand' | 'creator';
}

const TestimonialsSection = () => {
  const testimonials: Testimonial[] = [
    {
      content: "EyeBounty has transformed how we work with creators. We've seen a 3x ROI on our campaigns and only pay for actual performance.",
      author: "Alex Johnson",
      role: "Marketing Director",
      company: "FashionForward",
      avatar: "/placeholder.svg",
      type: 'brand'
    },
    {
      content: "As a creator, I love that I can monetize my content based on its actual performance. The platform is intuitive and payouts are reliable.",
      author: "Samantha Lee",
      role: "Content Creator",
      company: "200K Followers",
      avatar: "/placeholder.svg",
      type: 'creator'
    },
    {
      content: "The data transparency is incredible. We can see exactly how our campaigns perform in real-time, making optimization a breeze.",
      author: "Michael Torres",
      role: "Growth Manager",
      company: "EcoEssentials",
      avatar: "/placeholder.svg",
      type: 'brand'
    }
  ];

  return (
    <section className="py-20 px-4 bg-white">
      <div className="container mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">What Our Users Say</h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Success stories from brands and creators on our platform
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <div 
              key={index} 
              className="p-6 rounded-lg border hover:shadow-md transition-shadow flex flex-col"
            >
              <div className="mb-6 flex-grow">
                <blockquote className="text-gray-700 italic">"{testimonial.content}"</blockquote>
              </div>
              
              <div className="flex items-center gap-4">
                <Avatar>
                  <AvatarImage src={testimonial.avatar} alt={testimonial.author} />
                  <AvatarFallback>{testimonial.author.slice(0, 2)}</AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-medium">{testimonial.author}</div>
                  <div className="text-sm text-gray-500">{testimonial.role}</div>
                  <div className="text-sm text-gray-500">{testimonial.company}</div>
                </div>
                {testimonial.type === 'brand' ? (
                  <div className="ml-auto bg-blue-100 text-blue-800 text-xs py-1 px-2 rounded">Brand</div>
                ) : (
                  <div className="ml-auto bg-green-100 text-green-800 text-xs py-1 px-2 rounded">Creator</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
