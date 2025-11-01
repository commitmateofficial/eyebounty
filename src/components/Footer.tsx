
import React from 'react';
import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import youtubeImg from '@/assets/youtube.png';
import tiktokImg from '@/assets/tik-tok.png';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  
  return (
    <footer className="bg-gray-50 border-t py-12 px-4 md:px-6">
      <div className="container mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <Eye className="h-6 w-6 text-brand-600" />
              <span className="font-bold text-xl text-gray-900">EyeBounty</span>
            </Link>
            <p className="text-gray-600 mb-4">
              Connecting brands with creators for performance-based advertising.
            </p>
          </div>
          
          <div className="md:col-span-3 grid grid-cols-2 md:grid-cols-3 gap-8">
            <div>
              <h4 className="font-semibold text-gray-900 mb-4">For Brands</h4>
              <ul className="space-y-2">
                <li><Link to="/post-opportunity" className="text-gray-600 hover:text-gray-900">Post Opportunity</Link></li>
                <li><Link to="/brand-dashboard" className="text-gray-600 hover:text-gray-900">Brand Dashboard</Link></li>
                <li><Link to="/pricing" className="text-gray-600 hover:text-gray-900">Pricing</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-gray-900 mb-4">For Creators</h4>
              <ul className="space-y-2">
                <li><Link to="/opportunities" className="text-gray-600 hover:text-gray-900">Browse Opportunities</Link></li>
                <li><Link to="/creator-dashboard" className="text-gray-600 hover:text-gray-900">Creator Dashboard</Link></li>
                <li><Link to="/resources" className="text-gray-600 hover:text-gray-900">Resources</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-gray-900 mb-4">Company</h4>
              <ul className="space-y-2">
                <li><Link to="/about" className="text-gray-600 hover:text-gray-900">About Us</Link></li>
                <li><Link to="/contact" className="text-gray-600 hover:text-gray-900">Contact</Link></li>
                <li><Link to="/terms" className="text-gray-600 hover:text-gray-900">Terms of Service</Link></li>
                <li><Link to="/privacy" className="text-gray-600 hover:text-gray-900">Privacy Policy</Link></li>
              </ul>
            </div>
          </div>
        </div>
        
        <div className="border-t mt-12 pt-8 flex flex-col md:flex-row justify-between items-center">
          <p className="text-gray-600 text-sm mb-4 md:mb-0">
            © {currentYear} EyeBounty. All rights reserved.
          </p>
          <div className="flex space-x-6">
            <a href="https://www.tiktok.com" target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-gray-900">
              <span className="sr-only">TikTok</span>
              <img src={tiktokImg} alt="TikTok" className="h-6 w-6 object-contain" />
            </a>
            <a href="https://www.youtube.com" target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-gray-900">
              <span className="sr-only">YouTube</span>
              <img src={youtubeImg} alt="YouTube" className="h-6 w-6 object-contain" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
