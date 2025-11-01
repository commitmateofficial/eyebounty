
import React from 'react';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import AuthRoute from "@/components/AuthRoute";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Opportunities from "./pages/Opportunities";
import OpportunityDetail from "./pages/OpportunityDetail";
import CreateOpportunity from "./pages/CreateOpportunity";
import EditOpportunity from "./pages/EditOpportunity";
import ApplyOpportunity from "./pages/ApplyOpportunity";
import HowItWorks from "./pages/HowItWorks";
import Profile from "./pages/Profile";
import ProfileSettings from "./pages/ProfileSettings";
import NotFound from "./pages/NotFound";
import About from "./pages/About";

// Create a new QueryClient instance
const queryClient = new QueryClient();

const App = () => {
  return (
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route 
                  path="/dashboard" 
                  element={
                    <AuthRoute>
                      <Dashboard />
                    </AuthRoute>
                  } 
                />
                <Route 
                  path="/profile" 
                  element={
                    <AuthRoute>
                      <Profile />
                    </AuthRoute>
                  } 
                />
                <Route 
                  path="/profile-settings" 
                  element={
                    <AuthRoute allowedRoles={['creator']}>
                      <ProfileSettings />
                    </AuthRoute>
                  } 
                />
                <Route path="/opportunities" element={<Opportunities />} />
                <Route path="/opportunities/:id" element={<OpportunityDetail />} />
                <Route 
                  path="/opportunities/:id/apply" 
                  element={
                    <AuthRoute allowedRoles={['creator']}>
                      <ApplyOpportunity />
                    </AuthRoute>
                  } 
                />
                <Route 
                  path="/create-opportunity" 
                  element={
                    <AuthRoute allowedRoles={['brand']}>
                      <CreateOpportunity />
                    </AuthRoute>
                  } 
                />
                <Route 
                  path="/edit-opportunity/:id" 
                  element={
                    <AuthRoute allowedRoles={['brand']}>
                      <EditOpportunity />
                    </AuthRoute>
                  } 
                />
                <Route path="/how-it-works" element={<HowItWorks />} />
                <Route path="/about" element={<About />} />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </React.StrictMode>
  );
};

export default App;
