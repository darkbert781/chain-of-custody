// ─── Gemini API Helper ────────────────────────────────────────────────────────
// Model: gemini-2.0-flash-lite (previously named gemini-flash-latest)
// Auth:  X-goog-api-key header (preferred over ?key= query param)
// ─────────────────────────────────────────────────────────────────────────────

const GEMINI_MODEL = 'gemini-2.0-flash-lite';
const GEMINI_ENDPOINT = (model: string) =>
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

const geminiHeaders = (apiKey: string) => ({
    'Content-Type': 'application/json',
    'X-goog-api-key': apiKey,
});

const extractText = (json: any): string =>
    json?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

const throwIfNotOk = async (res: Response, label: string) => {
    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const msg = body?.error?.message || res.statusText || 'Unknown error';
        console.error(`[Forensic AI] ${label} Error:`, { status: res.status, msg });
        throw new Error(`${label} Failed: ${res.status} — ${msg}`);
    }
};

// ─── 1. Evidence Summary ────────────────────────────────────────────────────────
export async function generateEvidenceSummary(
    description: string,
    tags: string[],
    evidenceType: string
): Promise<string> {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) throw new Error('Gemini API key is missing. Check VITE_GEMINI_API_KEY in .env.local');

    const prompt = `Act as a forensic evidence analyst. Summarize the following evidence details concisely.
Extract key entities (people, places, items) from the description.

Evidence Type: ${evidenceType}
Tags: ${tags.join(', ')}
Description: ${description}

Keep the summary professional, clear, and brief.`;

    const res = await fetch(GEMINI_ENDPOINT(GEMINI_MODEL), {
        method: 'POST',
        headers: geminiHeaders(apiKey),
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });

    await throwIfNotOk(res, 'AI Summary');
    const data = await res.json();
    const text = extractText(data);
    if (!text) throw new Error('No summary was generated from the AI model.');
    return text;
}

// ─── 2. Evidence Chat ─────────────────────────────────────────────────────────
export async function chatWithEvidence(
    message: string,
    history: { role: 'user' | 'model'; parts: { text: string }[] }[],
    evidenceContext: any
): Promise<string> {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) throw new Error('Gemini API key is missing.');

    const systemInstruction = `Act as an expert Forensic Evidence Consultant.
You are analyzing a specific piece of evidence with the following details:
- ID: ${evidenceContext.id}
- Case: ${evidenceContext.caseNumber}
- Type: ${evidenceContext.evidenceType}
- Description: ${evidenceContext.description}
- Tags: ${(evidenceContext.tags || []).join(', ')}
- Custodian: ${evidenceContext.currentCustodian?.toText ? evidenceContext.currentCustodian.toText() : 'Electronic Ledger'}

Answer user questions based on this context.
If asked about details not provided, explain that they are not in the current forensic record.
Keep responses professional, analytical, and objective.`;

    console.log('[Forensic AI] Sending message to Gemini...', { message, contextId: evidenceContext.id });

    const res = await fetch(GEMINI_ENDPOINT(GEMINI_MODEL), {
        method: 'POST',
        headers: geminiHeaders(apiKey),
        body: JSON.stringify({
            contents: [
                ...history,
                {
                    role: 'user',
                    parts: [{ text: `System Instruction: ${systemInstruction}\n\nUser Question: ${message}` }],
                },
            ],
            generationConfig: { temperature: 0.7, maxOutputTokens: 1000 },
        }),
    });

    if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        console.error('[Forensic AI] Chat API Error:', { status: res.status, statusText: res.statusText, errorBody });
        const errorMessage = errorBody.error?.message || JSON.stringify(errorBody);
        throw new Error(`AI Chat Failed: ${res.status} - ${errorMessage}`);
    }

    const data = await res.json();
    return extractText(data) || 'No response received.';
}

// ─── 3. Technical Report ─────────────────────────────────────────────────────
export async function generateTechnicalReport(evidence: any): Promise<string> {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) throw new Error('Gemini API key is missing.');

    const prompt = `Act as a Senior Forensic Technical Writer. Generate a comprehensive Forensic Technical Report for the following evidence item:

EVIDENCE ID: ${evidence.id}
DOCKET NUMBER: ${evidence.caseNumber}
PROTOCOL TYPE: ${evidence.evidenceType}
DESCRIPTION: ${evidence.description}
TAGS: ${(evidence.tags || []).join(', ')}
STORAGE: ${evidence.storageLocation?.[0] || 'Unspecified'}
CUSTODIAN: ${evidence.currentCustodian?.toText ? evidence.currentCustodian.toText() : 'Authorized Ledger'}

The report MUST include:
1. Executive Summary
2. Technical Specifications
3. Forensic Analysis
4. Chain of Custody Integrity Report
5. Conclusion and Recommendations

Format the report using professional markdown with clear headings and structure.`;

    const res = await fetch(GEMINI_ENDPOINT(GEMINI_MODEL), {
        method: 'POST',
        headers: geminiHeaders(apiKey),
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
        }),
    });

    await throwIfNotOk(res, 'AI Report');
    const data = await res.json();
    return extractText(data) || 'Report generation failed.';
}
