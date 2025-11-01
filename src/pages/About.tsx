import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Rocket, Target, Shield, Users, TrendingUp, Heart } from 'lucide-react';

const About = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-grow">
        {/* Hero */}
        <section className="relative overflow-hidden py-20 px-4 bg-gradient-to-br from-brand-50 via-white to-violet-50">
          <div className="absolute -top-24 -right-16 w-72 h-72 bg-brand-300/20 rounded-full blur-3xl" />
          <div className="absolute -bottom-24 -left-16 w-72 h-72 bg-violet-300/20 rounded-full blur-3xl" />
          <div className="container mx-auto max-w-5xl relative z-10">
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">A transparent way to collaborate</h1>
              <p className="text-xl text-gray-600 mb-6">
                EyeBounty connects brands and creators through pay‑for‑performance campaigns. Clear incentives, verified views, and simple workflows.
              </p>
              <div className="flex gap-3">
                <Button asChild>
                  <a href="/how-it-works">How it works</a>
                </Button>
                <Button variant="outline" asChild>
                  <a href="/create-opportunity">Create a campaign</a>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Pillars */}
        <section className="py-16 px-4 bg-white">
          <div className="container mx-auto max-w-6xl">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-xl border">
                <div className="flex items-center gap-3 mb-3"><Target className="h-5 w-5 text-brand-600" /><h3 className="font-semibold">Performance first</h3></div>
                <p className="text-gray-600">Set a rate per 1,000 views. Campaigns scale on outcomes, not promises.</p>
              </div>
              <div className="p-6 rounded-xl border">
                <div className="flex items-center gap-3 mb-3"><Shield className="h-5 w-5 text-brand-600" /><h3 className="font-semibold">Verified tracking</h3></div>
                <p className="text-gray-600">We track views reliably and keep incentives aligned for brands and creators.</p>
              </div>
              <div className="p-6 rounded-xl border">
                <div className="flex items-center gap-3 mb-3"><Users className="h-5 w-5 text-brand-600" /><h3 className="font-semibold">Creator‑friendly</h3></div>
                <p className="text-gray-600">Apply, publish, and get paid. Keep your voice — we keep the process simple.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Values */}
        <section className="py-16 px-4 bg-gray-50">
          <div className="container mx-auto max-w-6xl">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-xl bg-white border">
                <div className="flex items-center gap-3 mb-2"><TrendingUp className="h-5 w-5 text-brand-600" /><h4 className="font-semibold">Clarity over hype</h4></div>
                <p className="text-gray-600">Understand performance at a glance with actionable metrics — not vanity stats.</p>
              </div>
              <div className="p-6 rounded-xl bg-white border">
                <div className="flex items-center gap-3 mb-2"><Rocket className="h-5 w-5 text-brand-600" /><h4 className="font-semibold">Fast to launch</h4></div>
                <p className="text-gray-600">Create a campaign in minutes. Approve creators and go live quickly.</p>
              </div>
              <div className="p-6 rounded-xl bg-white border">
                <div className="flex items-center gap-3 mb-2"><Heart className="h-5 w-5 text-brand-600" /><h4 className="font-semibold">Mutual success</h4></div>
                <p className="text-gray-600">Brands pay for outcomes. Creators earn for the value they drive.</p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default About;
