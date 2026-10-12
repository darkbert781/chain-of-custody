export interface SupplementApproval {
    approver: string;
    approverName: string;
    approverRole: string;
    timestamp: string;
    note?: string;
}

export interface SupplementRejection {
    approver: string;
    approverName: string;
    timestamp: string;
    reason: string;
}

export interface CaseSupplement {
    id: string;
    evidenceId: string;
    caseNumber: string;
    supplementType: 'File' | 'CrimeScenePhoto' | 'ForensicNote';
    title: string;
    description: string;
    submittedBy: string;
    submittedByName: string;
    submittedByRole: string;
    submittedAt: string;
    fileHash?: string;
    fileSize?: number;
    mimeType?: string;
    fileDataUrl?: string;
    photoDataUrl?: string;
    status: 'Pending' | 'Approved' | 'Rejected';
    requiredApprovals: number; // Always 2
    approvals: SupplementApproval[];
    rejections: SupplementRejection[];
    committedAt?: string;
}

const SUPPLEMENT_STORAGE_KEY = 'coc_case_supplements_v1';

export const getSupplementsForEvidence = (evidenceId: string): CaseSupplement[] => {
    try {
        const data = localStorage.getItem(SUPPLEMENT_STORAGE_KEY);
        if (!data) return [];
        const all: CaseSupplement[] = JSON.parse(data);
        return all.filter(s => s.evidenceId === evidenceId);
    } catch (e) {
        console.error("Failed to read supplements:", e);
        return [];
    }
};

export const getPendingSupplements = (): CaseSupplement[] => {
    try {
        const data = localStorage.getItem(SUPPLEMENT_STORAGE_KEY);
        if (!data) return [];
        const all: CaseSupplement[] = JSON.parse(data);
        return all.filter(s => s.status === 'Pending');
    } catch (e) {
        console.error("Failed to read pending supplements:", e);
        return [];
    }
};

export const createCaseSupplement = (supplement: Omit<CaseSupplement, 'id' | 'status' | 'requiredApprovals' | 'approvals' | 'rejections'>): CaseSupplement => {
    try {
        const data = localStorage.getItem(SUPPLEMENT_STORAGE_KEY);
        let all: CaseSupplement[] = data ? JSON.parse(data) : [];

        const newSupplement: CaseSupplement = {
            ...supplement,
            id: `supp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            status: 'Pending',
            requiredApprovals: 2,
            approvals: [],
            rejections: []
        };

        all.unshift(newSupplement);
        try {
            localStorage.setItem(SUPPLEMENT_STORAGE_KEY, JSON.stringify(all));
        } catch (storageErr) {
            console.warn("[SupplementStorage] LocalStorage quota reached, storing metadata only:", storageErr);
            // If quota is exceeded due to base64 payload, strip heavy data URLs but preserve metadata and hashes!
            const lightweightSupplement: CaseSupplement = {
                ...newSupplement,
                fileDataUrl: undefined,
                photoDataUrl: undefined
            };
            all[0] = lightweightSupplement;
            // Also keep only latest 20 supplements to prevent runaway growth
            all = all.slice(0, 20).map(s => ({
                ...s,
                fileDataUrl: undefined,
                photoDataUrl: undefined
            }));
            localStorage.setItem(SUPPLEMENT_STORAGE_KEY, JSON.stringify(all));
            return lightweightSupplement;
        }
        return newSupplement;
    } catch (e: any) {
        console.error("Failed to create supplement:", e);
        throw new Error(e?.message || "Could not save case supplement");
    }
};

export const approveCaseSupplement = (
    supplementId: string, 
    approverPrincipal: string, 
    approverName: string, 
    approverRole: string, 
    note?: string
): { updatedSupplement: CaseSupplement; isCommitted: boolean } => {
    try {
        const data = localStorage.getItem(SUPPLEMENT_STORAGE_KEY);
        if (!data) throw new Error("No supplements found");
        let all: CaseSupplement[] = JSON.parse(data);

        const index = all.findIndex(s => s.id === supplementId);
        if (index === -1) throw new Error("Supplement not found");

        const target = all[index];
        if (target.status !== 'Pending') {
            throw new Error("Supplement is no longer pending approval");
        }

        // Submitter cannot approve their own submission
        if (target.submittedBy === approverPrincipal) {
            throw new Error("Submitter cannot approve their own proposed case amendment");
        }

        // Cannot approve twice
        if (target.approvals.some(a => a.approver === approverPrincipal)) {
            throw new Error("You have already approved this case supplement");
        }

        const newApproval: SupplementApproval = {
            approver: approverPrincipal,
            approverName,
            approverRole,
            timestamp: new Date().toISOString(),
            note
        };

        target.approvals.push(newApproval);

        let isCommitted = false;
        if (target.approvals.length >= target.requiredApprovals) {
            target.status = 'Approved';
            target.committedAt = new Date().toISOString();
            isCommitted = true;
        }

        all[index] = target;
        localStorage.setItem(SUPPLEMENT_STORAGE_KEY, JSON.stringify(all));
        return { updatedSupplement: target, isCommitted };
    } catch (e: any) {
        console.error("Failed to approve supplement:", e);
        throw new Error(e.message || "Failed to approve supplement");
    }
};

export const rejectCaseSupplement = (
    supplementId: string, 
    approverPrincipal: string, 
    approverName: string, 
    reason: string
): CaseSupplement => {
    try {
        const data = localStorage.getItem(SUPPLEMENT_STORAGE_KEY);
        if (!data) throw new Error("No supplements found");
        let all: CaseSupplement[] = JSON.parse(data);

        const index = all.findIndex(s => s.id === supplementId);
        if (index === -1) throw new Error("Supplement not found");

        const target = all[index];
        target.rejections.push({
            approver: approverPrincipal,
            approverName,
            timestamp: new Date().toISOString(),
            reason
        });
        target.status = 'Rejected';

        all[index] = target;
        localStorage.setItem(SUPPLEMENT_STORAGE_KEY, JSON.stringify(all));
        return target;
    } catch (e: any) {
        console.error("Failed to reject supplement:", e);
        throw new Error(e.message || "Failed to reject supplement");
    }
};
