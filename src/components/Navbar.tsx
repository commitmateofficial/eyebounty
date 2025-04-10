
import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Eye } from 'lucide-react';

const Navbar = () => {
  return (
    <nav className="border-b py-4 px-4 md:px-6 bg-white">
      <div className="container mx-auto flex justify-between items-center">
        <Link to="/" className="flex items-center gap-2">
          <Eye className="h-6 w-6 text-brand-600" />
          <span className="font-bold text-xl text-gray-900">EyeBounty</span>
        </Link>
        
        <div className="hidden md:flex items-center gap-6">
          <Link to="/opportunities" className="text-gray-700 hover:text-gray-900">Opportunities</Link>
          <Link to="/how-it-works" className="text-gray-700 hover:text-gray-900">How It Works</Link>
          <Link to="/about" className="text-gray-700 hover:text-gray-900">About</Link>
        </div>
        
        <div className="flex items-center gap-3">
          <Link to="/login">
            <Button variant="outline">Log In</Button>
          </Link>
          <Link to="/register">
            <Button>Sign Up</Button>
          </Link>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
