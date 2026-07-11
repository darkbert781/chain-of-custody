import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { toast } from 'sonner';
import { getEvidenceActor } from '@/lib/ic/actors';

const getExtensionFromMime = (mimeType?: string): string => {
  if (!mimeType) return '.bin';
  const mt = mimeType.toLowerCase();
  if (mt === 'image/png') return '.png';
  if (mt === 'image/jpeg' || mt === 'image/jpg') return '.jpg';
  if (mt === 'image/gif') return '.gif';
  if (mt === 'application/pdf') return '.pdf';
  if (mt === 'text/plain') return '.txt';
  if (mt === 'application/zip') return '.zip';
  return '.bin';
};

const DownloadEvidence = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = searchParams.get('token');
    const evidenceId = searchParams.get('id');

    const run = async () => {
      if (!token) {
        setError('Missing download token in URL');
        setStatus('error');
        return;
      }

      setStatus('loading');
      setError(null);

      try {
        const actor = await getEvidenceActor();
        const result = await actor.redeemDownloadToken(token);
        const totalChunksOpt = Array.isArray(result) ? result[0] : result;

        if (totalChunksOpt === undefined || totalChunksOpt === null) {
          setStatus('error');
          setError('Download token is invalid, expired, or the file is unavailable.');
          return;
        }

        const totalChunks = Number(totalChunksOpt);
        let allChunks = new Uint8Array();

        for (let i = 0; i < totalChunks; i++) {
            const chunkOpt = await actor.getEvidenceChunk(evidenceId || "", BigInt(i));
            const chunkVal = Array.isArray(chunkOpt) ? chunkOpt[0] : chunkOpt;
            if (!chunkVal) {
                throw new Error(`Chunk ${i} missing`);
            }
            const chunkArray = new Uint8Array(chunkVal as any);
            const newBuffer = new Uint8Array(allChunks.length + chunkArray.length);
            newBuffer.set(allChunks);
            newBuffer.set(chunkArray, allChunks.length);
            allChunks = newBuffer;
        }

        const hashBuffer = await crypto.subtle.digest('SHA-256', allChunks.buffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

        let meta: any = null;
        if (evidenceId) {
          try {
            const metaResult = await actor.getEvidence(evidenceId);
            meta = Array.isArray(metaResult) ? metaResult[0] : metaResult;
          } catch {
            meta = null;
          }
        }

        if (meta && meta.hash !== hashHex) {
          setStatus('error');
          setError('Integrity Error: File hash mismatch! The file may have been tampered with.');
          return;
        }

        const base = (meta && (meta.caseNumber || meta.id)) || evidenceId || 'evidence';
        const mimeType = (meta && meta.mimeType) || 'application/octet-stream';
        const extension = meta?.fileExtension ? meta.fileExtension : getExtensionFromMime(mimeType);
        const filename = `${base}${extension}`;

        const blob = new Blob([allChunks as any], { type: mimeType });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);

        setStatus('success');
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        toast.error('Failed to download evidence', {
          description: message,
        });
        setStatus('error');
        setError(message);
      }
    };

    run();
  }, [searchParams]);

  return (
    <DashboardLayout>
      <div className="max-w-xl space-y-4">
        <h1 className="text-2xl font-semibold">Download Evidence</h1>
        {status === 'loading' && (
          <p className="text-sm text-muted-foreground">
            Validating token and preparing your download...
          </p>
        )}
        {status === 'success' && (
          <p className="text-sm text-muted-foreground">
            Your download should start automatically. If it did not, please check your browser's
            download bar or try generating a new link.
          </p>
        )}
        {status === 'error' && (
          <p className="text-sm text-destructive">
            {error || 'Download failed. Your link may be invalid or expired.'}
          </p>
        )}
      </div>
    </DashboardLayout>
  );
};

export default DownloadEvidence;
