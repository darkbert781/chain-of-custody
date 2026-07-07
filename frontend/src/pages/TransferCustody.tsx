import { useState, type FormEvent } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { getEvidenceActor } from '@/lib/ic/actors';
import { Principal } from '@dfinity/principal';
import { toast } from 'sonner';

const TransferCustody = () => {
  const [evidenceId, setEvidenceId] = useState('');
  const [toPrincipalText, setToPrincipalText] = useState('');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!evidenceId.trim() || !toPrincipalText.trim() || !reason.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    let toPrincipal: Principal;
    try {
      toPrincipal = Principal.fromText(toPrincipalText.trim());
    } catch (err) {
      toast.error('Invalid principal', {
        description: 'Please provide a valid Internet Computer principal ID',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const evidenceActor = await getEvidenceActor();
      const result = await evidenceActor.transferCustody(
        evidenceId.trim(),
        toPrincipal,
        reason.trim(),
      );

      const record = Array.isArray(result) ? result[0] : result;

      if (!record) {
        toast.error('Transfer failed', {
          description: 'Evidence not found or permission denied',
        });
        return;
      }

      toast.success('Custody transferred', {
        description: `New custodian: ${record.to.toText ? record.to.toText() : String(record.to)}`,
      });
    } catch (err) {
      toast.error('Failed to transfer custody', {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-xl space-y-6">
        <h1 className="text-2xl font-semibold">Transfer Custody</h1>
        <p className="text-sm text-muted-foreground">
          Transfer custody of an evidence item to another principal. Only the current custodian or an admin can perform this action.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="evidenceId">Evidence ID</Label>
            <Input
              id="evidenceId"
              value={evidenceId}
              onChange={(e) => setEvidenceId(e.target.value)}
              placeholder="ev-0"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="toPrincipal">Recipient principal</Label>
            <Input
              id="toPrincipal"
              value={toPrincipalText}
              onChange={(e) => setToPrincipalText(e.target.value)}
              placeholder="Principal ID of the recipient"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reason">Reason</Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for the transfer"
              rows={3}
            />
          </div>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Transferring...' : 'Transfer custody'}
          </Button>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default TransferCustody;
