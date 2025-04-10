
import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Instagram } from 'lucide-react';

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
            <a href="https://www.instagram.com" target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-gray-900">
              <span className="sr-only">Instagram</span>
              <Instagram className="h-6 w-6" />
            </a>
            <a href="https://www.tiktok.com" target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-gray-900">
              <span className="sr-only">TikTok</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                <path d="M9 12a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"></path>
                <path d="M16 8v.56a4 4 0 0 1-4 3.44"></path>
                <path d="M16 6.08c0-3.29-1.52-6.08-6-6.08-.34 0-.75.25-.75 1s.41.75.75.75c.97 0 1.37.21 1.86.5 1.43.91 1.12 5.14 1.12 5.14"></path>
                <path d="M12 12c0 1.66 1.34 3 3 3s3-1.34 3-3s-1.34-3-3-3c-.63 0-1.2.2-1.69.53"></path>
                <path d="M19 12c0 3.31-2.69 6-6 6s-6-2.69-6-6c0-2 .98-3.77 2.48-4.86"></path>
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
