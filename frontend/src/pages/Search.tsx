import { useEffect, useState, FormEvent } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getEvidenceActor } from '@/lib/ic/actors';
import { toast } from 'sonner';

const formatTimestamp = (ts: any) => {
  if (typeof ts === 'bigint') {
    const ms = Number(ts / 1000000n);
    return new Date(ms).toLocaleString();
  }
  if (typeof ts === 'number') {
    return new Date(ts).toLocaleString();
  }
  return String(ts);
};

const Search = () => {
  const [query, setQuery] = useState('');
  const [field, setField] = useState<'id' | 'case' | 'description' | 'tag'>('id');
  const [allEvidence, setAllEvidence] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const loadEvidence = async () => {
      setIsLoading(true);
      try {
        const actor = await getEvidenceActor();
        const list = await actor.listEvidence();
        const items = list || [];
        setAllEvidence(items);
        setResults(items);
      } catch (err) {
        toast.error('Failed to load evidence for search', {
          description: err instanceof Error ? err.message : String(err),
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadEvidence();
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();

    if (!q) {
      setResults(allEvidence);
      return;
    }

    const filtered = allEvidence.filter((item) => {
      if (field === 'id') {
        return String(item.id).toLowerCase().includes(q);
      }
      if (field === 'case') {
        return String(item.caseNumber || '').toLowerCase().includes(q);
      }
      if (field === 'description') {
        return String(item.description || '').toLowerCase().includes(q);
      }
      if (field === 'tag') {
        const tags = Array.isArray(item.tags) ? item.tags : [];
        return tags.some((t: string) => String(t).toLowerCase().includes(q));
      }
      return false;
    });

    setResults(filtered);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold">Search</h1>
          <p className="text-sm text-muted-foreground">
            Search evidence by ID, case number, description, or tags.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1 flex flex-col sm:flex-row gap-2">
            <select
              className="w-full sm:w-40 border border-border rounded-md bg-background px-2 py-2 text-sm"
              value={field}
              onChange={(e) => setField(e.target.value as any)}
            >
              <option value="id">Evidence ID</option>
              <option value="case">Case number</option>
              <option value="description">Description</option>
              <option value="tag">Tag</option>
            </select>
            <Input
              placeholder="Enter search text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? 'Searching...' : 'Search'}
          </Button>
        </form>

        <div className="border border-border rounded-lg overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[140px]">ID</TableHead>
                <TableHead>Case</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="font-mono text-xs">{e.id}</TableCell>
                  <TableCell className="text-xs">{e.caseNumber}</TableCell>
                  <TableCell className="text-xs max-w-md truncate" title={e.description}>
                    {e.description}
                  </TableCell>
                  <TableCell className="text-xs">{e.evidenceType}</TableCell>
                  <TableCell className="text-xs">{formatTimestamp(e.createdAt)}</TableCell>
                </TableRow>
              ))}
              {results.length === 0 && !isLoading && (
                <TableRow>
                  <TableCell colSpan={5} className="h-20 text-center text-xs text-muted-foreground">
                    No matching evidence found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Search;
