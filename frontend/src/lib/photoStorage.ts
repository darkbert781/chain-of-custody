import { getEvidenceActor } from './ic/actors';

export interface StoredCrimeScenePhoto {
    id: string;
    evidenceId: string;
    caseNumber?: string;
    name: string;
    dataUrl: string;
    size: number;
    mimeType: string;
    hash: string;
    caption?: string;
    createdAt: string;
    collectorName?: string;
}

const STORAGE_KEY = 'coc_crime_scene_photos_v1';
const PHOTO_CHUNK_PREFIX = 999000n; // Chunk index offset for evidence photos on canister

export const saveCrimeScenePhotos = (evidenceId: string, caseNumber: string, photos: {
    name: string;
    dataUrl: string;
    size: number;
    mimeType: string;
    hash: string;
    caption?: string;
    collectorName?: string;
}[]): StoredCrimeScenePhoto[] => {
    try {
        const existingData = localStorage.getItem(STORAGE_KEY);
        let allPhotos: StoredCrimeScenePhoto[] = existingData ? JSON.parse(existingData) : [];
        
        const newStoredPhotos: StoredCrimeScenePhoto[] = photos.map((p, index) => ({
            id: `${evidenceId}_photo_${Date.now()}_${index}`,
            evidenceId,
            caseNumber,
            name: p.name,
            dataUrl: p.dataUrl,
            size: p.size,
            mimeType: p.mimeType,
            hash: p.hash,
            caption: p.caption || '',
            createdAt: new Date().toISOString(),
            collectorName: p.collectorName || 'Investigator'
        }));

        allPhotos = [...allPhotos.filter(p => !newStoredPhotos.some(np => np.id === p.id)), ...newStoredPhotos];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(allPhotos));

        // Asynchronously synchronize photos to canister so all other users/investigators can view them
        syncPhotosToCanister(evidenceId, newStoredPhotos).catch(err => {
            console.warn('[PhotoStorage] Canister sync background notice:', err);
        });

        return newStoredPhotos;
    } catch (e) {
        console.error("Failed to save crime scene photos to localStorage:", e);
        return [];
    }
};

/**
 * Uploads photos to the canister chunkMap so any account viewing this evidence can retrieve them
 */
export const syncPhotosToCanister = async (evidenceId: string, photos: StoredCrimeScenePhoto[]): Promise<void> => {
    try {
        if (!photos || photos.length === 0) return;
        const actor = await getEvidenceActor();
        const jsonPayload = JSON.stringify(photos);
        const encoder = new TextEncoder();
        const payloadBytes = Array.from(encoder.encode(jsonPayload));
        
        // Save into canister under dedicated photo chunk index
        await actor.uploadEvidenceChunk(evidenceId, PHOTO_CHUNK_PREFIX, payloadBytes);
    } catch (err) {
        console.warn(`[PhotoStorage] Could not sync photos to canister for ${evidenceId}:`, err);
    }
};

/**
 * Reads photos from local cache synchronously
 */
export const getCrimeScenePhotos = (evidenceId: string): StoredCrimeScenePhoto[] => {
    try {
        const existingData = localStorage.getItem(STORAGE_KEY);
        if (!existingData) return [];
        const allPhotos: StoredCrimeScenePhoto[] = JSON.parse(existingData);
        return allPhotos.filter(p => p.evidenceId === evidenceId);
    } catch (e) {
        console.error("Failed to read crime scene photos:", e);
        return [];
    }
};

/**
 * Fetches photos from the canister for this evidence if not present in localStorage,
 * ensuring other users who received the evidence get the exact same photos!
 */
export const fetchAndSyncCrimeScenePhotos = async (evidenceId: string): Promise<StoredCrimeScenePhoto[]> => {
    // 1. Check local storage first
    const local = getCrimeScenePhotos(evidenceId);
    if (local.length > 0) return local;

    // 2. Fetch from canister chunkMap
    try {
        const actor = await getEvidenceActor();
        const chunkOpt = await actor.getEvidenceChunk(evidenceId, PHOTO_CHUNK_PREFIX) as any;
        const chunk = Array.isArray(chunkOpt) ? chunkOpt[0] : chunkOpt;
        
        if (chunk && chunk.length > 0) {
            const decoder = new TextDecoder();
            const jsonText = decoder.decode(new Uint8Array(chunk));
            const fetchedPhotos: StoredCrimeScenePhoto[] = JSON.parse(jsonText);
            
            if (Array.isArray(fetchedPhotos) && fetchedPhotos.length > 0) {
                // Cache into this user's local storage so it renders immediately
                const existingData = localStorage.getItem(STORAGE_KEY);
                let allPhotos: StoredCrimeScenePhoto[] = existingData ? JSON.parse(existingData) : [];
                allPhotos = [...allPhotos.filter(p => p.evidenceId !== evidenceId), ...fetchedPhotos];
                localStorage.setItem(STORAGE_KEY, JSON.stringify(allPhotos));
                return fetchedPhotos;
            }
        }
    } catch (err) {
        console.warn(`[PhotoStorage] Canister photo fetch failed for ${evidenceId}:`, err);
    }
    return [];
};

export const getAllCrimeScenePhotos = (): StoredCrimeScenePhoto[] => {
    try {
        const existingData = localStorage.getItem(STORAGE_KEY);
        if (!existingData) return [];
        return JSON.parse(existingData);
    } catch (e) {
        console.error("Failed to read all crime scene photos:", e);
        return [];
    }
};

export const fileToDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};

export const computeFileHash = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};
