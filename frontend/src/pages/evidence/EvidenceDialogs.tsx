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
import { Badge } from "@/components/ui/badge";
import { MoreVertical } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export interface TransferDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: (recipient: string, reason: string) => Promise<void>;
    isLoading: boolean;
    users?: { id: string, name: string, department: string }[];
}

export function TransferDialog({ open, onOpenChange, onConfirm, isLoading, users = [] }: TransferDialogProps) {
    const [principalStr, setPrincipalStr] = React.useState("");
    const [reason, setReason] = React.useState("");

    const handleConfirm = async () => {
        try {
            if (!reason.trim()) {
                toast.error("A reason for the transfer is required");
                return;
            }
            await onConfirm(principalStr, reason);
            onOpenChange(false);
            setPrincipalStr("");
            setReason("");
        } catch (e) {
            toast.error("Transfer failed");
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
                        <Label htmlFor="principal">Select Investigator</Label>
                        <Select value={principalStr} onValueChange={setPrincipalStr}>
                            <SelectTrigger id="principal">
                                <SelectValue placeholder="Choose recipient..." />
                            </SelectTrigger>
                            <SelectContent className="max-h-[300px]">
                                {users.map(u => (
                                    <SelectItem key={u.id} value={u.id}>
                                        <div className="flex flex-col">
                                            <span className="font-semibold">{u.name} <span className="text-muted-foreground font-normal">| {u.department}</span></span>
                                            <span className="text-[10px] text-muted-foreground font-mono truncate max-w-[300px]">{u.id}</span>
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2 mt-2">
                        <Label htmlFor="reason">Reason / Justification</Label>
                        <Input
                            id="reason"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="e.g. Lab analysis, physical inspection..."
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button onClick={handleConfirm} disabled={!principalStr || !reason.trim() || isLoading}>
                        {isLoading ? "Transferring..." : "Confirm Transfer"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export interface DispositionDialogProps {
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
                        <Input id="method" value={method} onChange={(e) => setMethod(e.target.value)} placeholder="Digital wipe, De-indexing..." />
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
                    <p className="text-sm text-muted-foreground leading-relaxed">
                        This evidence file is restricted. Please provide a legal or investigative justification for accessing the raw evidence file. Your request will be reviewed by an Administrator.
                    </p>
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

export interface CustodyRequestsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requests: any[];
  onAccept: (reqId: string, evidenceId: string, requester: string) => void;
  isLoading: boolean;
}

export const CustodyRequestsDialog = ({ open, onOpenChange, requests, onAccept, isLoading }: CustodyRequestsDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-xl">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-xl font-display">
          <MoreVertical className="w-5 h-5 text-blue-500" />
          Pending Custody Requests
        </DialogTitle>
        <DialogDescription>
          The following investigators have requested custody of this evidence. Accepting a request will immediately transfer custody to them.
        </DialogDescription>
      </DialogHeader>
      
      <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 mt-4">
        {requests.length === 0 ? (
           <div className="py-8 text-center text-muted-foreground text-sm font-medium">No pending requests found.</div>
        ) : (
           requests.map(req => (
             <div key={req.id} className="p-4 bg-muted/30 border border-border/50 rounded-2xl flex flex-col gap-3">
                <div className="flex justify-between items-start">
                   <div>
                      <h4 className="font-bold text-foreground text-sm">Requester ID</h4>
                      <p className="text-xs text-muted-foreground font-mono mt-1 break-all bg-muted/50 p-1.5 rounded-md border border-border/30">{req.requester.toString()}</p>
                   </div>
                   <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-0 text-[10px] uppercase mt-1">Pending</Badge>
                </div>
                <div className="text-sm bg-background p-3 rounded-xl border border-border/30 text-muted-foreground">
                   <span className="font-semibold text-foreground/70 block text-xs mb-1">Justification:</span>
                   {req.justification}
                </div>
                <Button 
                   onClick={() => onAccept(req.id, req.evidenceId, req.requester)} 
                   disabled={isLoading}
                   className="w-full mt-2"
                >
                   Accept & Transfer Custody
                </Button>
             </div>
           ))
        )}
      </div>
    </DialogContent>
  </Dialog>
);
