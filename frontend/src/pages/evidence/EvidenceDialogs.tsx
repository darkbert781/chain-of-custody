import * as React from "react";
import { Principal } from "@dfinity/principal";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

interface TransferDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: (recipient: Principal) => Promise<void>;
    isLoading: boolean;
}

export function TransferDialog({ open, onOpenChange, onConfirm, isLoading }: TransferDialogProps) {
    const [principal, setPrincipal] = React.useState("");

    const handleConfirm = async () => {
        try {
            const p = Principal.fromText(principal.trim());
            await onConfirm(p);
            onOpenChange(false);
            setPrincipal("");
        } catch (e) {
            toast.error("Invalid Principal ID");
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Transfer Custody</DialogTitle>
                    <DialogDescription>
                        Enter the Principal ID of the investigator you want to transfer this evidence to.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="principal">Recipient Principal ID</Label>
                        <Input
                            id="principal"
                            value={principal}
                            onChange={(e) => setPrincipal(e.target.value)}
                            placeholder="aaaaa-aa..."
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button onClick={handleConfirm} disabled={!principal || isLoading}>
                        {isLoading ? "Transferring..." : "Confirm Transfer"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

interface StorageDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: (location: string, packaging: string, seals: string[]) => Promise<void>;
    isLoading: boolean;
    initialData?: {
        location?: string;
        packaging?: string;
        seals?: string[];
    };
}

export function UpdateStorageDialog({ open, onOpenChange, onConfirm, isLoading, initialData }: StorageDialogProps) {
    const [location, setLocation] = React.useState(initialData?.location || "");
    const [packaging, setPackaging] = React.useState(initialData?.packaging || "");
    const [seals, setSeals] = React.useState(initialData?.seals?.join(", ") || "");

    React.useEffect(() => {
        if (open) {
            setLocation(initialData?.location || "");
            setPackaging(initialData?.packaging || "");
            setSeals(initialData?.seals?.join(", ") || "");
        }
    }, [open, initialData]);

    const handleConfirm = async () => {
        const parsedSeals = seals.split(",").map(s => s.trim()).filter(Boolean);
        await onConfirm(location, packaging, parsedSeals);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Update Storage Details</DialogTitle>
                    <DialogDescription>
                        Update the physical location and packaging information for this evidence.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="location">Storage Location</Label>
                        <Input id="location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Shelf A, Locker 42..." />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="packaging">Packaging Type</Label>
                        <Input id="packaging" value={packaging} onChange={(e) => setPackaging(e.target.value)} placeholder="Anti-static bag, Sealed box..." />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="seals">Seal / Tag Numbers</Label>
                        <Input id="seals" value={seals} onChange={(e) => setSeals(e.target.value)} placeholder="TAG-001, TAG-002..." />
                        <p className="text-[10px] text-muted-foreground">Separate multiple tags with commas.</p>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button onClick={handleConfirm} disabled={isLoading}>
                        {isLoading ? "Updating..." : "Save Changes"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

interface DispositionDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: (status: string, authority: string, method: string) => Promise<void>;
    isLoading: boolean;
    currentStatus?: string;
}

export function SetDispositionDialog({ open, onOpenChange, onConfirm, isLoading, currentStatus }: DispositionDialogProps) {
    const [status, setStatus] = React.useState(currentStatus || "Active");
    const [authority, setAuthority] = React.useState("");
    const [method, setMethod] = React.useState("");

    const handleConfirm = async () => {
        if (!authority || !method) {
            toast.error("Authority and method are required");
            return;
        }
        await onConfirm(status, authority, method);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Final Disposition</DialogTitle>
                    <DialogDescription>
                        Record the final status of this evidence. This action is recorded in the permanent audit trail.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label>New Status</Label>
                        <Select value={status} onValueChange={setStatus}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Active">Active</SelectItem>
                                <SelectItem value="Archived">Archived</SelectItem>
                                <SelectItem value="Returned">Returned to Owner</SelectItem>
                                <SelectItem value="Destroyed">Destroyed</SelectItem>
                                <SelectItem value="TransferredOut">Transferred Out</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="authority">Authorizing Official</Label>
                        <Input id="authority" value={authority} onChange={(e) => setAuthority(e.target.value)} placeholder="Name / Case Lead..." />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="method">Method / Protocol</Label>
                        <Input id="method" value={method} onChange={(e) => setMethod(e.target.value)} placeholder="Physical return, NIST destruction..." />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button onClick={handleConfirm} disabled={!authority || !method || isLoading}>
                        {isLoading ? "Recording..." : "Record Disposition"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export interface RequestAccessDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: (justification: string) => Promise<void>;
    isLoading: boolean;
}

export function RequestAccessDialog({ open, onOpenChange, onConfirm, isLoading }: RequestAccessDialogProps) {
    const [justification, setJustification] = React.useState("");

    const handleConfirm = async () => {
        if (!justification.trim()) {
            toast.error("Justification is required");
            return;
        }
        await onConfirm(justification);
        onOpenChange(false);
        setJustification("");
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Request Evidence Access</DialogTitle>
                    <DialogDescription>
                        This payload is restricted. Please provide a legal or investigative justification for accessing the raw payload. Your request will be reviewed by an Administrator.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="justification">Justification</Label>
                        <Input
                            id="justification"
                            value={justification}
                            onChange={(e) => setJustification(e.target.value)}
                            placeholder="Warrant #123 / Subpoena / Lab Analysis..."
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button onClick={handleConfirm} disabled={!justification.trim() || isLoading}>
                        {isLoading ? "Submitting..." : "Submit Request"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
