
import React, { useState } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import OpportunityCard from '@/components/OpportunityCard';
import { mockOpportunities } from '@/data/mockOpportunities';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, Sliders } from 'lucide-react';

const Opportunities = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [minRate, setMinRate] = useState('');
  
  const filterOpportunities = () => {
    return mockOpportunities.filter(opportunity => {
      const matchesSearch = opportunity.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                        opportunity.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        opportunity.brand.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesCategory = selectedCategory === '' || 
                          opportunity.tags.some(tag => tag.toLowerCase() === selectedCategory.toLowerCase());
      
      const matchesRate = minRate === '' || opportunity.paymentRate >= Number(minRate);
      
      return matchesSearch && matchesCategory && matchesRate;
    });
  };
  
  const filteredOpportunities = filterOpportunities();
  const categories = Array.from(new Set(mockOpportunities.flatMap(opp => opp.tags)));
  
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow">
        <div className="bg-gray-50 py-12 px-4">
          <div className="container mx-auto">
            <h1 className="text-3xl md:text-4xl font-bold mb-4">Explore Opportunities</h1>
            <p className="text-xl text-gray-600">
              Find brand campaigns that match your content style and audience
            </p>
          </div>
        </div>
        
        <div className="container mx-auto py-8 px-4">
          <div className="bg-white p-4 md:p-6 rounded-lg border mb-8">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-grow">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                  <Input
                    placeholder="Search opportunities..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              
              <div className="w-full md:w-1/4">
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Categories</SelectItem>
                    {categories.map(category => (
                      <SelectItem key={category} value={category}>{category}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="w-full md:w-1/5">
                <Select value={minRate} onValueChange={setMinRate}>
                  <SelectTrigger>
                    <SelectValue placeholder="Min Rate" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Any Rate</SelectItem>
                    <SelectItem value="5">$5+ per 1k views</SelectItem>
                    <SelectItem value="6">$6+ per 1k views</SelectItem>
                    <SelectItem value="7">$7+ per 1k views</SelectItem>
                    <SelectItem value="8">$8+ per 1k views</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <Button variant="outline" className="md:w-auto flex items-center gap-2">
                <Filter className="h-4 w-4" />
                More Filters
              </Button>
            </div>
            
            {(selectedCategory || minRate) && (
              <div className="mt-4 flex items-center gap-2">
                <Sliders className="h-4 w-4 text-gray-500" />
                <span className="text-sm text-gray-500">Active filters:</span>
                {selectedCategory && (
                  <Badge variant="outline" className="gap-1">
                    Category: {selectedCategory}
                  </Badge>
                )}
                {minRate && (
                  <Badge variant="outline" className="gap-1">
                    Min Rate: ${minRate}
                  </Badge>
                )}
                <Button 
                  variant="link" 
                  className="text-sm p-0 h-auto" 
                  onClick={() => {
                    setSelectedCategory('');
                    setMinRate('');
                  }}
                >
                  Clear all
                </Button>
              </div>
            )}
          </div>
          
          {filteredOpportunities.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredOpportunities.map((opportunity) => (
                <OpportunityCard key={opportunity.id} {...opportunity} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <h3 className="text-xl font-semibold mb-2">No opportunities found</h3>
              <p className="text-gray-600 mb-6">Try adjusting your search or filters</p>
              <Button 
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategory('');
                  setMinRate('');
                }}
              >
                Reset Filters
              </Button>
            </div>
          )}
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Opportunities;
