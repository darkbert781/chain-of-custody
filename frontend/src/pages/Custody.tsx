import { useState, useEffect, type FormEvent } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { getEvidenceActor } from '@/lib/ic/actors';
import { toast } from 'sonner';

import { unwrapMotokoOptional, parseMotokoTimestamp, parsePrincipalToString } from '@/lib/motokoUtils';

export interface CustodyRecord {
  id: string;
  evidenceId: string;
  from: string;
  to: string;
  timestamp: string;
  reason: string;
  previousHash: string | null;
  currentHash: string;
  signature: string;
  status: string;
  decidedBy: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
}

const Custody = () => {
  const [evidenceId, setEvidenceId] = useState('');
  const [records, setRecords] = useState<CustodyRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [incomingTransfers, setIncomingTransfers] = useState<CustodyRecord[]>([]);
  const [isLoadingIncoming, setIsLoadingIncoming] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);

  const handleLoad = async (e: FormEvent) => {
    e.preventDefault();
    if (!evidenceId.trim()) {
      toast.error('Please provide an evidence ID');
      return;
    }
    setIsLoading(true);
    try {
      const evidenceActor = await getEvidenceActor();
      const result: any = await evidenceActor.getCustodyChain(evidenceId.trim());
      const normalized = (result || []).map((raw: any) => ({
        id: raw.id,
        evidenceId: raw.evidenceId,
        from: parsePrincipalToString(raw.from),
        to: parsePrincipalToString(raw.to),
        timestamp: parseMotokoTimestamp(raw.timestamp)?.toLocaleString() || '',
        reason: raw.reason,
        previousHash: unwrapMotokoOptional(raw.previousHash),
        currentHash: raw.currentHash,
        signature: raw.signature,
        status: Object.keys(raw.status || { 'Pending': null })[0],
        decidedBy: parsePrincipalToString(unwrapMotokoOptional(raw.decidedBy)),
        decidedAt: parseMotokoTimestamp(unwrapMotokoOptional(raw.decidedAt))?.toLocaleString() || null,
        decisionNote: unwrapMotokoOptional(raw.decisionNote)
      }));
      setRecords(normalized);
    } catch (err) {
      toast.error('Failed to load custody chain', {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadFile = async (id: string) => {
    setDownloadingId(id);
    try {
      const evidenceActor = await getEvidenceActor();
      const result = await evidenceActor.getEvidenceFile(id);
      const bytesOpt = Array.isArray(result) ? result[0] : result;

      if (!bytesOpt) {
        toast.error('File not found', {
          description: 'The evidence file is unavailable or you do not have access.',
        });
        return;
      }

      const byteArray =
        bytesOpt instanceof Uint8Array
          ? bytesOpt
          : new Uint8Array(bytesOpt as number[]);

      const filename = `evidence-${String(id)}.bin`;

      const blob = new Blob([byteArray as any], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      toast.success('Download started', {
        description: filename,
      });
    } catch (err) {
      toast.error('Failed to download evidence', {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const loadIncoming = async () => {
    setIsLoadingIncoming(true);
    try {
      const evidenceActor = await getEvidenceActor();
      const result: any = await evidenceActor.getMyIncomingTransfers();
      const mapped = (result || []).map((raw: any) => ({
        id: raw.id,
        evidenceId: raw.evidenceId,
        from: parsePrincipalToString(raw.from),
        to: parsePrincipalToString(raw.to),
        timestamp: parseMotokoTimestamp(raw.timestamp)?.toLocaleString() || '',
        reason: raw.reason,
        previousHash: unwrapMotokoOptional(raw.previousHash),
        currentHash: raw.currentHash,
        signature: raw.signature,
        status: Object.keys(raw.status || { 'Pending': null })[0],
        decidedBy: parsePrincipalToString(unwrapMotokoOptional(raw.decidedBy)),
        decidedAt: parseMotokoTimestamp(unwrapMotokoOptional(raw.decidedAt))?.toLocaleString() || null,
        decisionNote: unwrapMotokoOptional(raw.decisionNote)
      }));
      setIncomingTransfers(mapped);
    } catch (err) {
      toast.error('Failed to load incoming transfers', {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoadingIncoming(false);
    }
  };

  useEffect(() => {
    loadIncoming();
  }, []);

  const handleAcceptTransfer = async (transfer: CustodyRecord) => {
    const { id: custodyId, evidenceId } = transfer;
    try {
      setAcceptingId(custodyId);
      const evidenceActor = await getEvidenceActor();
      const result = await evidenceActor.acceptTransfer(custodyId);
      const updated = Array.isArray(result) ? result[0] : result;

      if (!updated) {
        toast.error('Failed to accept transfer', {
          description: 'Transfer not found or permission denied.',
        });
        return;
      }

      toast.success('Custody transfer accepted', {
        description: `Evidence ${evidenceId} is now in your custody`,
      });

      await loadIncoming();
    } catch (err) {
      toast.error('Failed to accept transfer', {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setAcceptingId(null);
    }
  };

  const handleRejectTransfer = async (transfer: CustodyRecord) => {
    const { id: custodyId, evidenceId } = transfer;
    const note = window.prompt('Optional note/reason for rejecting this transfer', '');
    if (note === null) {
      return;
    }

    try {
      setRejectingId(custodyId);
      const evidenceActor = await getEvidenceActor();
      const result = await evidenceActor.rejectTransfer(custodyId, note ?? '');
      const updated = Array.isArray(result) ? result[0] : result;

      if (!updated) {
        toast.error('Failed to reject transfer', {
          description: 'Transfer not found or permission denied.',
        });
        return;
      }

      toast.success('Custody transfer rejected', {
        description: `Evidence ${evidenceId} will remain with the current custodian`,
      });

      await loadIncoming();
    } catch (err) {
      toast.error('Failed to reject transfer', {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setRejectingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="max-w-xl space-y-4">
          <h1 className="text-2xl font-semibold">Custody Chain</h1>
          <p className="text-sm text-muted-foreground">
            View the full chain of custody for a specific evidence item.
          </p>
          <form onSubmit={handleLoad} className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 space-y-2">
              <Label htmlFor="evidenceId">Evidence ID</Label>
              <Input
                id="evidenceId"
                value={evidenceId}
                onChange={(e) => setEvidenceId(e.target.value)}
                placeholder="ev-0"
              />
            </div>
            <div className="flex items-end pt-6">
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Loading...' : 'Load chain'}
              </Button>
            </div>
          </form>
        </div>

        <div className="rounded-xl border border-border bg-card">
          <div className="p-4 border-b border-border flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold">Transfers</h2>
            <p className="text-xs text-muted-foreground">{records.length} record(s)</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50">
                  <th className="px-4 py-2 text-left">ID</th>
                  <th className="px-4 py-2 text-left">From</th>
                  <th className="px-4 py-2 text-left">To</th>
                  <th className="px-4 py-2 text-left">Reason</th>
                  <th className="px-4 py-2 text-left">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {records.map((r, idx) => (
                  <tr key={idx} className="hover:bg-muted/30">
                    <td className="px-4 py-2 font-mono text-xs">{r.id}</td>
                    <td className="px-4 py-2 text-xs">{r.from}</td>
                    <td className="px-4 py-2 text-xs">{r.to}</td>
                    <td className="px-4 py-2 text-xs">{r.reason}</td>
                    <td className="px-4 py-2 text-xs">{r.timestamp}</td>
                  </tr>
                ))}
                {records.length === 0 && (
                  <tr>
                    <td className="px-4 py-6 text-center text-xs text-muted-foreground" colSpan={5}>
                      No custody records loaded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card">
          <div className="p-4 border-b border-border flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold">Incoming Transfers</h2>
            <p className="text-xs text-muted-foreground">
              {isLoadingIncoming
                ? 'Loading...'
                : `${incomingTransfers.length} transfer${incomingTransfers.length === 1 ? '' : 's'
                } where you are the recipient`}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50">
                  <th className="px-4 py-2 text-left">Evidence ID</th>
                  <th className="px-4 py-2 text-left">From</th>
                  <th className="px-4 py-2 text-left">Reason</th>
                  <th className="px-4 py-2 text-left">Time</th>
                  <th className="px-4 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {incomingTransfers.map((t) => (
                  <tr key={`${t.custodyId}-${t.timestamp}`} className="hover:bg-muted/30">
                    <td className="px-4 py-2 font-mono text-xs">{t.evidenceId}</td>
                    <td className="px-4 py-2 text-xs">{t.from}</td>
                    <td className="px-4 py-2 text-xs max-w-xs truncate">{t.reason}</td>
                    <td className="px-4 py-2 text-xs">{t.timestamp}</td>
                    <td className="px-4 py-2 text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={downloadingId === t.evidenceId}
                          onClick={() => handleDownloadFile(t.evidenceId)}
                        >
                          {downloadingId === t.evidenceId ? 'Downloading...' : 'Download'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={acceptingId === t.custodyId}
                          onClick={() => handleAcceptTransfer(t)}
                        >
                          {acceptingId === t.custodyId ? 'Accepting...' : 'Accept'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={rejectingId === t.custodyId}
                          onClick={() => handleRejectTransfer(t)}
                        >
                          {rejectingId === t.custodyId ? 'Rejecting...' : 'Reject'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {incomingTransfers.length === 0 && !isLoadingIncoming && (
                  <tr>
                    <td
                      className="px-4 py-6 text-center text-xs text-muted-foreground"
                      colSpan={5}
                    >
                      You have no incoming custody transfers yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Custody;
