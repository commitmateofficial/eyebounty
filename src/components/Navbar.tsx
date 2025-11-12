
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Eye, User, LogOut } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import BubbleMenu from './BubbleMenu';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Navbar = () => {
  const { user, userRole, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const menuItems = [
    {
      label: 'Home',
      href: '/',
      ariaLabel: 'Home',
      rotation: -8,
      hoverStyles: { bgColor: '#7c3aed', textColor: '#ffffff' }
    },
    {
      label: 'How It Works',
      href: '/how-it-works',
      ariaLabel: 'How It Works',
      rotation: 8,
      hoverStyles: { bgColor: '#10b981', textColor: '#ffffff' }
    },
    {
      label: 'About',
      href: '/about',
      ariaLabel: 'About Us',
      rotation: -8,
      hoverStyles: { bgColor: '#f59e0b', textColor: '#ffffff' }
    },
    ...(user ? [
      {
        label: 'Dashboard',
        href: '/dashboard',
        ariaLabel: 'Dashboard',
        rotation: 8,
        hoverStyles: { bgColor: '#ef4444', textColor: '#ffffff' }
      }
    ] : [
      {
        label: 'Sign Up',
        href: '/register',
        ariaLabel: 'Sign Up',
        rotation: 8,
        hoverStyles: { bgColor: '#8b5cf6', textColor: '#ffffff' }
      }
    ])
  ];

  return (
    <div className="relative">
      {/* Only show BubbleMenu (logo and hamburger) when user is NOT logged in */}
      {!user && (
        <BubbleMenu
          logo={
            <Link to="/" className="flex items-center gap-2">
              <Eye className="h-6 w-6 text-brand-600" />
              <span className="font-bold text-xl text-gray-900">EyeBounty</span>
            </Link>
          }
          items={menuItems}
          menuAriaLabel="Toggle navigation"
          menuBg="#ffffff"
          menuContentColor="#111111"
          useFixedPosition={false}
          animationEase="back.out(1.5)"
          animationDuration={0.5}
          staggerDelay={0.12}
        />
      )}
      
      {/* User menu - positioned on the right when logged in */}
      {user && (
        <div className="fixed top-8 right-8 z-[10001] pointer-events-auto">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="rounded-full bg-white shadow-[0_4px_16px_rgba(0,0,0,0.12)] w-12 h-12 md:w-14 md:h-14"
              >
                <User className="h-5 w-5" />
                <span className="sr-only">User menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>
                {user.user_metadata?.name || user.email}
              </DropdownMenuLabel>
              <DropdownMenuLabel className="text-xs font-normal text-gray-500">
                {userRole === 'brand' ? 'Brand Account' : 'Creator Account'}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/dashboard">Dashboard</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/opportunities">Browse Opportunities</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/profile">Profile</Link>
              </DropdownMenuItem>
              {userRole === 'creator' && (
                <DropdownMenuItem asChild>
                  <Link to="/profile-settings">Settings</Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut} className="text-red-600">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Sign out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      
      {/* Login/Signup buttons for non-authenticated users */}
      {!user && (
        <div className="fixed top-8 right-24 z-[10001] flex items-center gap-3 pointer-events-auto">
          <Link to="/login">
            <Button variant="outline" className="bg-white shadow-[0_4px_16px_rgba(0,0,0,0.12)] rounded-full px-6">Log In</Button>
          </Link>
        </div>
      )}
    </div>
  );
};

export default Navbar;
