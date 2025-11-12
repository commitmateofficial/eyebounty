
import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import OpportunityCard from '@/components/OpportunityCard';
import { fetchOpportunities, fetchApplicationsByCreator } from '@/services/opportunityService';
import { Opportunity } from '@/types/database.types';
import { useQuery } from '@tanstack/react-query';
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
import { Search, Filter, Sliders, Tag, X } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command";
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

const Opportunities = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [minRate, setMinRate] = useState('any');
  const [categories, setCategories] = useState<string[]>([]);
  const [showTagSearch, setShowTagSearch] = useState(false);
  const [tagSearchTerm, setTagSearchTerm] = useState('');
  
  const navigate = useNavigate();
  const { user, userRole } = useAuth();
  
  const { data: opportunities, isLoading, error } = useQuery({
    queryKey: ['opportunities'],
    queryFn: fetchOpportunities,
  });

  // Fetch creator's applications to filter out already applied opportunities
  const { data: creatorApplications } = useQuery({
    queryKey: ['creatorApplications', user?.id],
    queryFn: () => fetchApplicationsByCreator(user!.id),
    enabled: !!user && userRole === 'creator',
  });
  
  useEffect(() => {
    if (opportunities) {
      const allTags = opportunities.flatMap(opp => opp.tags || []);
      const uniqueCategories = Array.from(new Set(allTags)).filter(Boolean);
      setCategories(uniqueCategories);
    }
  }, [opportunities]);
  
  const filterOpportunities = () => {
    if (!opportunities) return [];
    
    // Get list of opportunity IDs the creator has already applied to
    const appliedOpportunityIds = new Set(
      creatorApplications?.map(app => app.opportunity_id) || []
    );
    
    return opportunities.filter(opportunity => {
      // For creators, filter out opportunities they've already applied to
      if (user && userRole === 'creator' && appliedOpportunityIds.has(opportunity.id)) {
        return false;
      }
      
      const matchesSearch = 
        opportunity.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
        opportunity.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        opportunity.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (opportunity.tags && opportunity.tags.some(tag => 
          tag.toLowerCase().includes(searchTerm.toLowerCase())
        ));
      
      const matchesCategory = selectedCategory === 'all' || 
        (opportunity.tags && opportunity.tags.some(tag => 
          tag.toLowerCase() === selectedCategory.toLowerCase()
        ));
      
      const matchesRate = minRate === 'any' || opportunity.payment_rate >= Number(minRate);
      
      return matchesSearch && matchesCategory && matchesRate;
    });
  };
  
  const filteredTags = (searchTerm: string) => {
    if (!categories.length) return [];
    return categories.filter(tag => 
      tag.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };
  
  const handleTagSelect = (tag: string) => {
    setSearchTerm(tag);
    setShowTagSearch(false);
  };
  
  const filteredOpportunities = filterOpportunities();
  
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
              <div className="flex-grow relative">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                  <Input
                    placeholder="Search by title, description or tags..."
                    className="pl-10 pr-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onFocus={() => setShowTagSearch(true)}
                  />
                  {searchTerm && (
                    <Button 
                      variant="ghost" 
                      size="icon"
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6"
                      onClick={() => setSearchTerm('')}
                    >
                      <span className="sr-only">Clear</span>
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                
                {showTagSearch && (
                  <div className="absolute z-10 w-full mt-1 bg-white rounded-md shadow-lg border">
                    <Command className="rounded-lg border shadow-md">
                      <CommandInput 
                        placeholder="Search tags..." 
                        value={tagSearchTerm}
                        onValueChange={setTagSearchTerm}
                      />
                      <CommandList>
                        <CommandEmpty>No tags found.</CommandEmpty>
                        <CommandGroup heading="Available Tags">
                          {filteredTags(tagSearchTerm).map(tag => (
                            <CommandItem 
                              key={tag} 
                              value={tag}
                              onSelect={() => handleTagSelect(tag)}
                              className="flex items-center gap-2"
                            >
                              <Tag className="h-4 w-4" />
                              {tag}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </div>
                )}
              </div>
              
              <div className="w-full md:w-1/4">
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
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
                    <SelectItem value="any">Any Rate</SelectItem>
                    <SelectItem value="1">$1+ per 1k views</SelectItem>
                    <SelectItem value="3">$3+ per 1k views</SelectItem>
                    <SelectItem value="5">$5+ per 1k views</SelectItem>
                    <SelectItem value="10">$10+ per 1k views</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <Button variant="outline" className="md:w-auto flex items-center gap-2">
                <Filter className="h-4 w-4" />
                More Filters
              </Button>
            </div>
            
            {(selectedCategory !== 'all' || minRate !== 'any') && (
              <div className="mt-4 flex items-center gap-2">
                <Sliders className="h-4 w-4 text-gray-500" />
                <span className="text-sm text-gray-500">Active filters:</span>
                {selectedCategory !== 'all' && (
                  <Badge variant="outline" className="gap-1">
                    Category: {selectedCategory}
                  </Badge>
                )}
                {minRate !== 'any' && (
                  <Badge variant="outline" className="gap-1">
                    Min Rate: ${minRate}
                  </Badge>
                )}
                <Button 
                  variant="link" 
                  className="text-sm p-0 h-auto" 
                  onClick={() => {
                    setSelectedCategory('all');
                    setMinRate('any');
                  }}
                >
                  Clear all
                </Button>
              </div>
            )}
          </div>
          
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="border rounded-lg p-6">
                  <Skeleton className="h-6 w-3/4 mb-4" />
                  <Skeleton className="h-4 w-1/2 mb-2" />
                  <Skeleton className="h-24 w-full mb-4" />
                  <Skeleton className="h-8 w-28 mt-4" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <h3 className="text-xl font-semibold mb-2">Error loading opportunities</h3>
              <p className="text-gray-600 mb-6">Please try again later</p>
              <Button onClick={() => window.location.reload()}>Retry</Button>
            </div>
          ) : filteredOpportunities.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredOpportunities.map((opportunity) => (
                <OpportunityCard 
                  key={opportunity.id} 
                  {...opportunity}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <h3 className="text-xl font-semibold mb-2">No opportunities found</h3>
              <p className="text-gray-600 mb-6">
                {user && userRole === 'creator' 
                  ? "You've already applied to all matching opportunities, or try adjusting your filters"
                  : "Try adjusting your search or filters"}
              </p>
              <Button 
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategory('all');
                  setMinRate('any');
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
