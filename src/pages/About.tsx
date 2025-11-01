import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

const About = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow py-12 px-4 bg-white">
        <div className="container mx-auto max-w-4xl">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">About EyeBounty</h1>
          <p className="text-lg text-gray-600 mb-8">
            EyeBounty connects brands with creators through performance-based campaigns. Brands pay per 1,000 views, creators earn from verified performance, and everyone gets transparent analytics.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 border rounded-lg bg-gray-50">
              <h3 className="font-semibold mb-2">For Brands</h3>
              <p className="text-gray-600">Launch campaigns, approve creators, and track ROI with CPCV transparency.</p>
            </div>
            <div className="p-6 border rounded-lg bg-gray-50">
              <h3 className="font-semibold mb-2">For Creators</h3>
              <p className="text-gray-600">Apply to campaigns, post content on TikTok/YouTube, and get paid for real views.</p>
            </div>
            <div className="p-6 border rounded-lg bg-gray-50">
              <h3 className="font-semibold mb-2">Trust & Safety</h3>
              <p className="text-gray-600">Verified view tracking and secure payouts via Paystack.</p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default About;
