import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';

interface ProfileData {
  full_name: string;
  bio: string;
  bank_name: string;
  bank_code: string;
  account_number: string;
  account_name: string;
  mpesa_phone_number: string;
  mpesa_name: string;
  preferred_payout_method: 'bank' | 'mpesa';
}

export default function ProfileSettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileData>({
    full_name: '',
    bio: '',
    bank_name: '',
    bank_code: '',
    account_number: '',
    account_name: '',
    mpesa_phone_number: '',
    mpesa_name: '',
    preferred_payout_method: 'mpesa',
  });

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setProfile({
          full_name: data.full_name || '',
          bio: data.bio || '',
          bank_name: data.bank_name || '',
          bank_code: data.bank_code || '',
          account_number: data.account_number || '',
          account_name: data.account_name || '',
          mpesa_phone_number: data.mpesa_phone_number || '',
          mpesa_name: data.mpesa_name || '',
          preferred_payout_method: data.preferred_payout_method || 'mpesa',
        });
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast({
        title: 'Error',
        description: 'Failed to load profile data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          ...profile,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Profile updated successfully',
      });
    } catch (error) {
      console.error('Error saving profile:', error);
      toast({
        title: 'Error',
        description: 'Failed to save profile',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: keyof ProfileData, value: string) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="full_name">Full Name</Label>
            <Input
              id="full_name"
              value={profile.full_name}
              onChange={(e) => handleInputChange('full_name', e.target.value)}
              placeholder="Enter your full name"
            />
          </div>
          <div>
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              value={profile.bio}
              onChange={(e) => handleInputChange('bio', e.target.value)}
              placeholder="Tell us about yourself..."
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payout Method</CardTitle>
          <p className="text-sm text-muted-foreground">
            Choose how you want to receive your earnings
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="preferred_payout_method">Preferred Method</Label>
            <select
              id="preferred_payout_method"
              value={profile.preferred_payout_method}
              onChange={(e) => handleInputChange('preferred_payout_method', e.target.value as 'bank' | 'mpesa')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="mpesa">M-Pesa (Mobile Money)</option>
              <option value="bank">Bank Transfer</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {profile.preferred_payout_method === 'mpesa' && (
        <Card>
          <CardHeader>
            <CardTitle>M-Pesa Details</CardTitle>
            <p className="text-sm text-muted-foreground">
              Enter your M-Pesa details to receive payments
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="mpesa_phone_number">M-Pesa Phone Number</Label>
              <Input
                id="mpesa_phone_number"
                value={profile.mpesa_phone_number}
                onChange={(e) => handleInputChange('mpesa_phone_number', e.target.value)}
                placeholder="254XXXXXXXXX (e.g., 254712345678)"
                maxLength={12}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Must start with 254 (Kenya country code)
              </p>
            </div>
            <div>
              <Label htmlFor="mpesa_name">Name on M-Pesa Account</Label>
              <Input
                id="mpesa_name"
                value={profile.mpesa_name}
                onChange={(e) => handleInputChange('mpesa_name', e.target.value)}
                placeholder="Enter name as registered on M-Pesa"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {profile.preferred_payout_method === 'bank' && (
        <Card>
          <CardHeader>
            <CardTitle>Bank Details</CardTitle>
            <p className="text-sm text-muted-foreground">
              Enter your bank account details to receive payments
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="bank_name">Bank Name</Label>
              <Input
                id="bank_name"
                value={profile.bank_name}
                onChange={(e) => handleInputChange('bank_name', e.target.value)}
                placeholder="e.g., First Bank of Nigeria"
              />
            </div>
            <div>
              <Label htmlFor="bank_code">Bank Code</Label>
              <Input
                id="bank_code"
                value={profile.bank_code}
                onChange={(e) => handleInputChange('bank_code', e.target.value)}
                placeholder="e.g., 011 (3-digit code)"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Find your bank code from Paystack's bank list
              </p>
            </div>
            <div>
              <Label htmlFor="account_number">Account Number</Label>
              <Input
                id="account_number"
                value={profile.account_number}
                onChange={(e) => handleInputChange('account_number', e.target.value)}
                placeholder="Enter your 10-digit account number"
                maxLength={10}
              />
            </div>
            <div>
              <Label htmlFor="account_name">Account Name</Label>
              <Input
                id="account_name"
                value={profile.account_name}
                onChange={(e) => handleInputChange('account_name', e.target.value)}
                placeholder="Account holder name (as per bank records)"
              />
            </div>
          </CardContent>
        </Card>
      )}

      <Button 
        onClick={handleSave} 
        disabled={saving}
        className="w-full"
      >
        {saving ? 'Saving...' : 'Save Profile'}
      </Button>
    </div>
  );
}