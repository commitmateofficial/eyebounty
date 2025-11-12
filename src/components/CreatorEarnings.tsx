import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { requestPayout, fetchCreatorPayouts } from '@/services/opportunityService';
import { supabase } from '@/integrations/supabase/client';
import { DollarSign, TrendingUp, Clock, CheckCircle, XCircle, Wallet } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

interface CreatorEarningsProps {
  creatorId: string;
  applications: any[];
}

export default function CreatorEarnings({ creatorId, applications }: CreatorEarningsProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedApplication, setSelectedApplication] = useState<string | null>(null);
  const [payoutMethod, setPayoutMethod] = useState<'bank' | 'mpesa'>('mpesa');
  const [isProcessing, setIsProcessing] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Fetch creator's profile to check payout details
  const { data: profile } = useQuery({
    queryKey: ['creatorProfile', creatorId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', creatorId)
        .single();
      
      if (error) throw error;
      return data;
    },
  });

  // Fetch creator's payouts
  const { data: payouts } = useQuery({
    queryKey: ['creatorPayouts', creatorId],
    queryFn: () => fetchCreatorPayouts(creatorId),
  });

  // Calculate total earnings and unpaid amount
  const approvedApplications = applications?.filter(app => app.status === 'approved') || [];
  const totalEarned = approvedApplications.reduce((sum, app) => sum + (app.earned_amount || 0), 0);
  const totalUnpaid = approvedApplications.reduce((sum, app) => sum + (app.unpaid_amount || 0), 0);
  const totalPaidOut = payouts?.filter(p => p.status === 'success').reduce((sum, p) => sum + (p.amount || 0), 0) || 0;

  // Check if payout details are complete
  const hasPayoutDetails = profile && (
    (payoutMethod === 'bank' && profile.bank_code && profile.account_number && profile.account_name) ||
    (payoutMethod === 'mpesa' && profile.mpesa_phone_number && profile.mpesa_name)
  );

  const handleWithdraw = async (applicationId: string) => {
    if (!hasPayoutDetails) {
      toast({
        title: 'Payout Details Required',
        description: `Please complete your ${payoutMethod === 'bank' ? 'bank' : 'M-Pesa'} details in your profile settings.`,
        variant: 'destructive',
      });
      return;
    }

    setIsProcessing(true);
    try {
      const result = await requestPayout(applicationId, payoutMethod);
      
      if (result.success) {
        toast({
          title: 'Payout Requested',
          description: 'Your payout request has been submitted successfully. You will receive payment within 1-3 business days.',
        });
        
        // Refresh data
        queryClient.invalidateQueries({ queryKey: ['creatorApplications'] });
        queryClient.invalidateQueries({ queryKey: ['creatorPayouts'] });
        setDialogOpen(false);
      } else {
        toast({
          title: 'Payout Failed',
          description: result.error || 'Failed to request payout. Please try again.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error requesting payout:', error);
      toast({
        title: 'Error',
        description: 'An unexpected error occurred. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'processing':
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-100 text-green-800';
      case 'processing':
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Earnings Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Earned</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalEarned)}</div>
            <p className="text-xs text-muted-foreground">
              From {approvedApplications.length} approved campaign{approvedApplications.length !== 1 ? 's' : ''}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available to Withdraw</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatCurrency(totalUnpaid)}</div>
            <p className="text-xs text-muted-foreground">
              {totalUnpaid >= 1 ? 'Ready for withdrawal' : `Minimum $1 required`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Paid Out</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalPaidOut)}</div>
            <p className="text-xs text-muted-foreground">
              Successfully transferred
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Withdraw Button and Applications */}
      <Card>
        <CardHeader>
          <CardTitle>Withdraw Earnings</CardTitle>
          <CardDescription>
            Request payout for your approved campaigns (minimum $1)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {approvedApplications.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No approved applications yet. Apply to campaigns to start earning!
            </p>
          ) : (
            <div className="space-y-3">
              {approvedApplications.map((app) => (
                <div key={app.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <h4 className="font-medium">{app.opportunity?.title || 'Campaign'}</h4>
                    <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                      <span>Earned: {formatCurrency(app.earned_amount || 0)}</span>
                      <span>Unpaid: {formatCurrency(app.unpaid_amount || 0)}</span>
                      <span>{app.view_count || 0} views</span>
                    </div>
                  </div>
                  
                  {app.unpaid_amount >= 1 ? (
                    <Dialog open={dialogOpen && selectedApplication === app.id} onOpenChange={(open) => {
                      setDialogOpen(open);
                      if (open) setSelectedApplication(app.id);
                    }}>
                      <DialogTrigger asChild>
                        <Button size="sm">
                          Withdraw {formatCurrency(app.unpaid_amount)}
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Request Payout</DialogTitle>
                          <DialogDescription>
                            Choose your preferred payout method to receive {formatCurrency(app.unpaid_amount)}
                          </DialogDescription>
                        </DialogHeader>
                        
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label>Payout Method</Label>
                            <RadioGroup value={payoutMethod} onValueChange={(value) => setPayoutMethod(value as 'bank' | 'mpesa')}>
                              <div className="flex items-center space-x-2">
                                <RadioGroupItem value="mpesa" id="mpesa" />
                                <Label htmlFor="mpesa" className="font-normal cursor-pointer">
                                  M-Pesa (Mobile Money) - Instant
                                </Label>
                              </div>
                              <div className="flex items-center space-x-2">
                                <RadioGroupItem value="bank" id="bank" />
                                <Label htmlFor="bank" className="font-normal cursor-pointer">
                                  Bank Transfer - 1-3 business days
                                </Label>
                              </div>
                            </RadioGroup>
                          </div>

                          {!hasPayoutDetails && (
                            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                              <p className="text-sm text-yellow-800">
                                Please complete your {payoutMethod === 'bank' ? 'bank' : 'M-Pesa'} details in{' '}
                                <a href="/profile-settings" className="underline font-medium">
                                  Profile Settings
                                </a>{' '}
                                before requesting a payout.
                              </p>
                            </div>
                          )}
                        </div>

                        <DialogFooter>
                          <Button
                            variant="outline"
                            onClick={() => setDialogOpen(false)}
                            disabled={isProcessing}
                          >
                            Cancel
                          </Button>
                          <Button
                            onClick={() => handleWithdraw(app.id)}
                            disabled={isProcessing || !hasPayoutDetails}
                          >
                            {isProcessing ? 'Processing...' : 'Confirm Withdrawal'}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  ) : (
                    <Badge variant="secondary">
                      Below minimum
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payout History */}
      {payouts && payouts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Payout History</CardTitle>
            <CardDescription>
              Track your withdrawal requests and payments
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {payouts.map((payout) => (
                <div key={payout.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium">{payout.opportunities?.title || 'Campaign'}</h4>
                      {getStatusIcon(payout.status)}
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                      <span>{formatCurrency(payout.amount)}</span>
                      <span>{payout.payout_method === 'mpesa' ? 'M-Pesa' : 'Bank Transfer'}</span>
                      <span>{new Date(payout.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <Badge className={getStatusColor(payout.status)}>
                    {payout.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
