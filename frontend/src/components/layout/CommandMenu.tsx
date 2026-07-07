import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
    Calculator,
    Calendar,
    CreditCard,
    Settings,
    Smile,
    User,
    LayoutDashboard,
    FileBox,
    Users,
    FileText,
    Upload,
    RefreshCw,
    Search,
    BarChart3,
    FileSpreadsheet,
    ShieldCheck,
    HelpCircle,
} from "lucide-react";

import {
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
    CommandShortcut,
} from "@/components/ui/command";

export function CommandMenu() {
    const [open, setOpen] = React.useState(false);
    const navigate = useNavigate();

    React.useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                setOpen((open) => !open);
            }
        };

        document.addEventListener("keydown", down);
        return () => document.removeEventListener("keydown", down);
    }, []);

    const runCommand = React.useCallback((command: () => void) => {
        setOpen(false);
        command();
    }, []);

    return (
        <CommandDialog open={open} onOpenChange={setOpen}>
            <CommandInput placeholder="Type a command or search..." />
            <CommandList>
                <CommandEmpty>No results found.</CommandEmpty>
                <CommandGroup heading="Navigation">
                    <CommandItem onSelect={() => runCommand(() => navigate("/dashboard"))}>
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        <span>Dashboard</span>
                    </CommandItem>
                    <CommandItem onSelect={() => runCommand(() => navigate("/evidence"))}>
                        <FileBox className="mr-2 h-4 w-4" />
                        <span>Evidence Registry</span>
                    </CommandItem>
                    <CommandItem onSelect={() => runCommand(() => navigate("/custody"))}>
                        <Users className="mr-2 h-4 w-4" />
                        <span>Custody Management</span>
                    </CommandItem>
                    <CommandItem onSelect={() => runCommand(() => navigate("/audit"))}>
                        <FileText className="mr-2 h-4 w-4" />
                        <span>Audit Trail</span>
                    </CommandItem>
                </CommandGroup>
                <CommandSeparator />
                <CommandGroup heading="Actions">
                    <CommandItem onSelect={() => runCommand(() => navigate("/submit"))}>
                        <Upload className="mr-2 h-4 w-4" />
                        <span>Submit Evidence</span>
                    </CommandItem>
                    <CommandItem onSelect={() => runCommand(() => navigate("/transfer"))}>
                        <RefreshCw className="mr-2 h-4 w-4" />
                        <span>Transfer Custody</span>
                    </CommandItem>
                    <CommandItem onSelect={() => runCommand(() => navigate("/search"))}>
                        <Search className="mr-2 h-4 w-4" />
                        <span>Advanced Search</span>
                    </CommandItem>
                </CommandGroup>
                <CommandSeparator />
                <CommandGroup heading="Analytics & Reports">
                    <CommandItem onSelect={() => runCommand(() => navigate("/analytics"))}>
                        <BarChart3 className="mr-2 h-4 w-4" />
                        <span>Analytics Dashboard</span>
                    </CommandItem>
                    <CommandItem onSelect={() => runCommand(() => navigate("/reports"))}>
                        <FileSpreadsheet className="mr-2 h-4 w-4" />
                        <span>System Reports</span>
                    </CommandItem>
                    <CommandItem onSelect={() => runCommand(() => navigate("/verify"))}>
                        <ShieldCheck className="mr-2 h-4 w-4" />
                        <span>Blockchain Verification</span>
                    </CommandItem>
                </CommandGroup>
                <CommandSeparator />
                <CommandGroup heading="Settings">
                    <CommandItem onSelect={() => runCommand(() => navigate("/settings"))}>
                        <Settings className="mr-2 h-4 w-4" />
                        <span>General Settings</span>
                    </CommandItem>
                    <CommandItem onSelect={() => runCommand(() => navigate("/help"))}>
                        <HelpCircle className="mr-2 h-4 w-4" />
                        <span>Help & Documentation</span>
                    </CommandItem>
                </CommandGroup>
            </CommandList>
        </CommandDialog>
    );
}
