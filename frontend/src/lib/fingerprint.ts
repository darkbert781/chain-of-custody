export function getBrowserFingerprint(): string {
  try {
    const context = {
      userAgent: navigator.userAgent,
      language: navigator.language,
      platform: navigator.platform,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      screenResolution: `${window.screen.width}x${window.screen.height}`,
      colorDepth: window.screen.colorDepth,
      hardwareConcurrency: navigator.hardwareConcurrency || 'unknown',
      deviceMemory: (navigator as any).deviceMemory || 'unknown',
      timestamp: new Date().toISOString()
    };
    return JSON.stringify(context);
  } catch (error) {
    return JSON.stringify({ error: "Failed to generate fingerprint", timestamp: new Date().toISOString() });
  }
}
