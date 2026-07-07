import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { getEvidenceActor } from '@/lib/ic/actors';
import { useAuthStore } from '@/stores/authStore';
import { toast } from 'sonner';
import {
    MessageSquare,
    Plus,
    Trash2,
    Clock,
    Save,
    FileBox,
    Search,
    Download,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const NOTES_KEY = 'forensicchain_investigator_notes';

interface Note {
    id: string;
    evidenceId: string;
    author: string;
    text: string;
    createdAt: number;
}

const loadNotes = (): Note[] => {
    try { return JSON.parse(localStorage.getItem(NOTES_KEY) || '[]'); }
    catch { return []; }
};

const saveNotes = (notes: Note[]) => {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
};

const InvestigatorNotes = () => {
    const { user } = useAuthStore();
    const [evidenceList, setEvidenceList] = useState<any[]>([]);
    const [notes, setNotes] = useState<Note[]>(loadNotes);
    const [selectedEvidenceId, setSelectedEvidenceId] = useState<string>('');
    const [draftText, setDraftText] = useState('');
    const [evidenceSearch, setEvidenceSearch] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                const actor = await getEvidenceActor();
                const list = await actor.listEvidence();
                setEvidenceList((list || []) as any[]);
                if (list && list.length > 0) setSelectedEvidenceId((list[0] as any).id);
            } catch {
                toast.error('Failed to load evidence list');
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, []);

    const filteredEvidence = useMemo(() =>
        evidenceList.filter(e =>
            !evidenceSearch || e.id.includes(evidenceSearch) || e.caseNumber?.toLowerCase().includes(evidenceSearch.toLowerCase())
        ), [evidenceList, evidenceSearch]);

    const evidenceNotes = useMemo(() =>
        notes.filter(n => n.evidenceId === selectedEvidenceId)
            .sort((a, b) => b.createdAt - a.createdAt),
        [notes, selectedEvidenceId]);

    const selectedEvidence = evidenceList.find(e => e.id === selectedEvidenceId);

    const addNote = () => {
        if (!draftText.trim()) { toast.error('Note cannot be empty'); return; }
        if (!selectedEvidenceId) { toast.error('Select an evidence item first'); return; }
        const newNote: Note = {
            id: `note-${Date.now()}`,
            evidenceId: selectedEvidenceId,
            author: user?.name || user?.principal || 'Investigator',
            text: draftText.trim(),
            createdAt: Date.now(),
        };
        const updated = [newNote, ...notes];
        setNotes(updated);
        saveNotes(updated);
        setDraftText('');
        toast.success('Note added successfully');
    };

    const deleteNote = (id: string) => {
        const updated = notes.filter(n => n.id !== id);
        setNotes(updated);
        saveNotes(updated);
        toast.success('Note removed');
    };

    const exportNotes = () => {
        const content = evidenceNotes.map(n =>
            `[${new Date(n.createdAt).toLocaleString()}] ${n.author}\n${n.text}\n`
        ).join('\n---\n\n');
        const blob = new Blob([`INVESTIGATOR NOTES — Evidence: ${selectedEvidenceId}\n${'='.repeat(60)}\n\n${content}`], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `notes-${selectedEvidenceId}-${Date.now()}.txt`;
        a.click(); URL.revokeObjectURL(url);
        toast.success('Notes exported');
    };

    return (
        <DashboardLayout>
            <div className="space-y-6 pb-10">
                <div className="px-1 space-y-1.5">
                    <h1 className="text-4xl font-extrabold tracking-tight text-foreground/90">
                        Investigator <span className="text-primary italic">Notes</span>
                    </h1>
                    <p className="text-muted-foreground flex items-center gap-2 font-medium">
                        <MessageSquare className="w-4 h-4 text-primary" />
                        Local forensic annotations tied to evidence items. Notes are stored securely on this device.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Evidence Selector */}
                    <div className="lg:col-span-1 rounded-2xl border border-border bg-card overflow-hidden flex flex-col">
                        <div className="px-4 py-3 border-b border-border">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground/50" />
                                <input
                                    type="text"
                                    placeholder="Filter evidence..."
                                    value={evidenceSearch}
                                    onChange={e => setEvidenceSearch(e.target.value)}
                                    className="w-full h-8 pl-8 pr-3 rounded-lg bg-muted/30 text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/30"
                                />
                            </div>
                        </div>
                        <div className="overflow-y-auto flex-1 divide-y divide-border max-h-[65vh]">
                            {isLoading ? (
                                <div className="p-6 text-center text-xs text-muted-foreground">Loading evidence...</div>
                            ) : filteredEvidence.map((e: any) => {
                                const noteCount = notes.filter(n => n.evidenceId === e.id).length;
                                return (
                                    <button
                                        key={e.id}
                                        onClick={() => setSelectedEvidenceId(e.id)}
                                        className={cn(
                                            'w-full px-4 py-3 text-left hover:bg-muted/30 transition-colors',
                                            selectedEvidenceId === e.id && 'bg-primary/8 ring-inset ring-1 ring-primary/20'
                                        )}
                                    >
                                        <p className="font-mono text-[10px] text-primary font-semibold truncate">{e.id}</p>
                                        <p className="text-xs text-muted-foreground truncate mt-0.5">{e.caseNumber}</p>
                                        {noteCount > 0 && (
                                            <span className="text-[9px] bg-primary/10 text-primary font-bold px-1.5 py-0.5 rounded-full mt-1 inline-block">
                                                {noteCount} note{noteCount > 1 ? 's' : ''}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Notes Panel */}
                    <div className="lg:col-span-2 flex flex-col gap-4">
                        {/* Evidence header */}
                        {selectedEvidence && (
                            <div className="rounded-xl border border-border bg-card px-5 py-4 flex items-center gap-4">
                                <FileBox className="w-5 h-5 text-primary shrink-0" />
                                <div className="flex-1 min-w-0">
                                    <p className="font-mono text-xs text-primary font-bold truncate">{selectedEvidence.id}</p>
                                    <p className="text-xs text-muted-foreground truncate">{selectedEvidence.caseNumber} — {selectedEvidence.description}</p>
                                </div>
                                {evidenceNotes.length > 0 && (
                                    <Button variant="outline" size="sm" onClick={exportNotes} className="gap-2 text-xs h-8 shrink-0">
                                        <Download className="w-3.5 h-3.5" />Export
                                    </Button>
                                )}
                            </div>
                        )}

                        {/* Add note textarea */}
                        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                            <label className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">New Forensic Note</label>
                            <textarea
                                value={draftText}
                                onChange={e => setDraftText(e.target.value)}
                                rows={4}
                                placeholder="Record your forensic observations, analysis notes, or custody annotations here..."
                                className="w-full rounded-lg bg-muted/30 border border-border text-sm text-foreground placeholder:text-muted-foreground/40 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none transition-all"
                            />
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] text-muted-foreground">Local storage • Not on-chain</span>
                                <Button onClick={addNote} className="gap-2 h-9 text-xs font-bold">
                                    <Plus className="w-3.5 h-3.5" />Add Note
                                </Button>
                            </div>
                        </div>

                        {/* Notes list */}
                        <div className="space-y-3">
                            <AnimatePresence mode="popLayout">
                                {evidenceNotes.length === 0 ? (
                                    <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground opacity-60">
                                        No notes for this evidence item. Add your first forensic annotation above.
                                    </div>
                                ) : evidenceNotes.map(n => (
                                    <motion.div
                                        key={n.id}
                                        layout
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, height: 0 }}
                                        className="rounded-xl border border-border bg-card px-5 py-4"
                                    >
                                        <div className="flex items-start justify-between gap-3 mb-2">
                                            <div>
                                                <span className="text-xs font-semibold text-foreground">{n.author}</span>
                                                <div className="flex items-center gap-1 text-[10px] text-muted-foreground mt-0.5">
                                                    <Clock className="w-3 h-3" />{new Date(n.createdAt).toLocaleString()}
                                                </div>
                                            </div>
                                            <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                                                onClick={() => deleteNote(n.id)}>
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </Button>
                                        </div>
                                        <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{n.text}</p>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default InvestigatorNotes;
