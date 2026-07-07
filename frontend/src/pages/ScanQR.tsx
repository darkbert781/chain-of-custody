import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export const ScanQR = () => {
    const navigate = useNavigate();
    const [scanResult, setScanResult] = useState<string | null>(null);

    useEffect(() => {
        // Only initialize scanner if we don't have a result yet
        if (scanResult) return;

        let scanner: Html5QrcodeScanner | null = null;

        // Slight delay to ensure DOM element is ready
        const timer = setTimeout(() => {
            scanner = new Html5QrcodeScanner(
                "reader",
                {
                    fps: 10,
                    qrbox: { width: 250, height: 250 },
                    aspectRatio: 1.0,
                },
        /* verbose= */ false
            );

            scanner.render((decodedText) => {
                setScanResult(decodedText);
                scanner?.clear();

                try {
                    // Check if this is a ForensicChain URL (e.g. /custody?id=ev-0)
                    const url = new URL(decodedText);
                    if (url.pathname.includes('/custody') || url.pathname.includes('/evidence')) {
                        toast.success('Evidence QR Identified!');
                        navigate(`${url.pathname}${url.search}`);
                    } else {
                        toast.info('QR Code Scanned', { description: decodedText });
                    }
                } catch (e) {
                    // Not a valid URL, just raw text
                    toast.info('QR Scanned (Text)', { description: decodedText });
                }
            }, (error) => {
                // Ignore expected ongoing scan failures
                // console.warn(error);
            });
        }, 200);

        return () => {
            clearTimeout(timer);
            if (scanner) {
                scanner.clear().catch(e => console.error("Failed to clear scanner", e));
            }
        };
    }, [scanResult, navigate]);

    return (
        <DashboardLayout>
            <div className="max-w-2xl mx-auto space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">Scan Evidence Label</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Point your camera at the physical evidence QR code to instantly pull up its custody chain.
                    </p>
                </div>

                <div className="bg-card border border-border rounded-xl overflow-hidden p-1 shadow-sm">
                    {!scanResult ? (
                        <div id="reader" className="w-full bg-black/5 rounded-lg overflow-hidden [&_*]:!font-sans" />
                    ) : (
                        <div className="p-12 text-center flex flex-col items-center justify-center space-y-4">
                            <div className="w-16 h-16 bg-success/20 text-success rounded-full flex items-center justify-center mb-2">
                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-lg font-medium text-foreground">Scan Successful</h3>
                                <p className="text-sm text-muted-foreground break-all max-w-md mx-auto mt-2">
                                    {scanResult}
                                </p>
                            </div>
                            <Button onClick={() => setScanResult(null)} variant="outline" className="mt-4">
                                Scan Another Label
                            </Button>
                        </div>
                    )}
                </div>

                {!scanResult && (
                    <div className="text-center p-4 bg-muted/50 rounded-lg border border-border text-sm text-muted-foreground">
                        Allow camera permissions when prompted. Position the code inside the square box.
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default ScanQR;
