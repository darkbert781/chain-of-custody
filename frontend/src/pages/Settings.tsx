import { useState, useEffect, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getEvidenceActor } from '@/lib/ic/actors';
import { toast } from 'sonner';
import { parsePrincipalToString } from '@/lib/motokoUtils';

const Settings = () => {
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [roleSelections, setRoleSelections] = useState<Record<string, string>>({});
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const navigate = useNavigate();

  const handleCopyPrincipal = async (principalText: string) => {
    try {
      await navigator.clipboard.writeText(principalText);
      toast.success('Principal copied to clipboard');
    } catch (err) {
      console.error('Failed to copy principal', err);
      toast.error('Failed to copy principal ID');
    }
  };

  useEffect(() => {
    const checkRole = async () => {
      try {
        const evidenceActor = await getEvidenceActor();
        const currentResult = await evidenceActor.getCurrentUser();
        const currentUser = Array.isArray(currentResult) ? currentResult[0] : currentResult;

        if (!currentUser) {
          setIsAdmin(false);
          setIsRegistered(false);
          return;
        }

        setName(currentUser.name);
        setDepartment(currentUser.department);
        setIsRegistered(true);

        const currentRoleKey = Object.keys(currentUser.role || {})[0] || 'Viewer';
        setIsAdmin(currentRoleKey === 'Admin');
      } catch (err) {
        console.error('Failed to check user role', err);
        setIsAdmin(false);
        setIsRegistered(false);
      }
    };

    checkRole();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !department.trim()) {
      toast.error('Please fill in all fields');
      return;
    }
    setIsSubmitting(true);
    try {
      const evidenceActor = await getEvidenceActor();
      if (isRegistered) {
        await evidenceActor.updateUser(name.trim(), department.trim());
        toast.success('Profile updated successfully');
      } else {
        const user = await evidenceActor.registerUser(name.trim(), department.trim()) as any;
        const roleLabel = Object.keys(user.role as any)[0];
        if (user.isActive) {
          toast.success('User registered and approved', {
            description: `Role: ${roleLabel}`,
          });
          setIsRegistered(true);
        } else {
          toast.success('User registered, awaiting admin approval', {
            description: `Assigned role: ${roleLabel}. You will be notified once approved.`,
          });
          navigate('/awaiting-approval');
        }
      }
    } catch (err) {
      toast.error(isRegistered ? 'Failed to update profile' : 'Failed to register user', {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const loadUsers = async () => {
    setIsLoadingUsers(true);
    try {
      const evidenceActor = await getEvidenceActor();
      const currentResult = await evidenceActor.getCurrentUser();
      const currentUser = Array.isArray(currentResult) ? currentResult[0] : currentResult;

      if (!currentUser) {
        toast.error('You are not registered as a user');
        return;
      }

      const currentRoleKey = Object.keys(currentUser.role || {})[0] || 'Viewer';
      if (currentRoleKey !== 'Admin') {
        toast.error('Only admins can load users', {
          description: 'Sign in with an admin account to manage and approve users.',
        });
        return;
      }

      const result = await evidenceActor.listUsers() as any[];
      setUsers(result || []);
    } catch (err) {
      toast.error('Failed to load users', {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoadingUsers(false);
    }
  };

  const approveUser = async (user: any) => {
    const principalText = parsePrincipalToString(user.id);
    const currentRoleKey = Object.keys(user.role || {})[0] || 'Viewer';
    const selected = roleSelections[principalText] ?? currentRoleKey;

    const roleVariant: any = { [selected]: null };

    try {
      const evidenceActor = await getEvidenceActor();
      const result = await evidenceActor.approveUser(user.id, roleVariant);
      const updated = Array.isArray(result) ? result[0] : result;
      if (!updated) {
        toast.error('Failed to approve user');
        return;
      }
      toast.success('User approved', {
        description: `Principal ${principalText} is now ${selected}`,
      });
      await loadUsers();
    } catch (err) {
      toast.error('Failed to approve user', {
        description: err instanceof Error ? err.message : String(err),
      });
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8 pb-10 max-w-7xl mx-auto w-full px-2 sm:px-4 lg:px-8 pt-4">
        <div className="flex flex-col gap-1 mb-8">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            User Profile & Settings
          </h1>
          <p className="text-muted-foreground font-medium text-sm">
            {isRegistered ? 'Update your user profile details.' : 'Register your user profile so that your Internet Identity principal is associated with a role in the chain-of-custody system.'}
          </p>
        </div>
        <div className="max-w-xl space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="h-12 rounded-xl bg-muted/30 border-none focus:ring-1 focus:ring-primary/40 transition-all"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="department">Department or unit</Label>
              <Textarea
                id="department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Digital Forensics Unit"
                rows={2}
                className="rounded-xl bg-muted/30 border-none focus:ring-1 focus:ring-primary/40 transition-all"
              />
            </div>
            <Button type="submit" disabled={isSubmitting} className="rounded-xl h-12 px-8 font-bold tracking-widest uppercase">
              {isSubmitting ? 'Saving...' : (isRegistered ? 'Update Profile' : 'Register user')}
            </Button>
          </form>
        </div>

        {isAdmin && (
          <div className="pt-10 border-t border-border/50 space-y-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between mb-8">
              <div className="flex flex-col gap-1">
                <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Admin: User Management</h1>
                <p className="text-muted-foreground font-medium text-sm">
                  Load and manage registered users. Only admins can successfully approve users.
                </p>
              </div>
              <Button onClick={loadUsers} disabled={isLoadingUsers} className="rounded-xl h-10 px-6 font-bold tracking-widest uppercase">
                {isLoadingUsers ? 'Loading...' : 'Load users'}
              </Button>
            </div>

            {users.length > 0 && (
              <div className="border border-border rounded-lg overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableHead className="w-[260px]">Principal</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((u: any) => {
                      const principalText = parsePrincipalToString(u.id);
                      const roleKey = Object.keys(u.role || {})[0] || 'Viewer';
                      const isActive = Boolean(u.isActive);
                      const selection = roleSelections[principalText] ?? roleKey;

                      return (
                        <TableRow key={principalText}>
                          <TableCell className="align-top font-mono text-[11px] text-muted-foreground">
                            <div className="flex items-center gap-2">
                              <span title={principalText} className="truncate max-w-[140px] inline-block align-bottom">
                                {principalText}
                              </span>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="h-6 px-2 text-xs"
                                onClick={() => handleCopyPrincipal(principalText)}
                              >
                                Copy
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell className="align-top font-medium">{u.name}</TableCell>
                          <TableCell className="align-top">
                            <span className="truncate block max-w-[150px]" title={u.department}>
                              {u.department}
                            </span>
                          </TableCell>
                          <TableCell className="align-top">
                            <Badge variant="outline">{roleKey}</Badge>
                          </TableCell>
                          <TableCell className="align-top">
                            <Badge variant={isActive ? 'default' : 'secondary'} className={isActive ? 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20' : ''}>
                              {isActive ? 'Approved' : 'Pending'}
                            </Badge>
                          </TableCell>
                          <TableCell className="align-top text-right">
                            {isActive ? (
                              <span className="text-muted-foreground text-xs">No actions</span>
                            ) : (
                              <div className="flex items-center justify-end gap-2">
                                <select
                                  className="border border-border rounded px-2 py-1 bg-background text-xs"
                                  value={selection}
                                  onChange={(e) =>
                                    setRoleSelections((prev) => ({
                                      ...prev,
                                      [principalText]: e.target.value,
                                    }))
                                  }
                                >
                                  <option value="Admin">Admin</option>
                                  <option value="Investigator">Investigator</option>
                                  <option value="Auditor">Auditor</option>
                                  <option value="Viewer">Viewer</option>
                                </select>
                                <Button
                                  size="sm"
                                  onClick={() => approveUser(u)}
                                >
                                  Approve
                                </Button>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Settings;
