'use client';

/**
 * BarcodeScanner — wraps html5-qrcode in a lazy-loaded client component.
 *
 * Props:
 *   onScan(code)  — called once per successful scan with the decoded string
 *   onClose()     — called when the user dismisses the scanner
 *
 * Always renders a manual-entry fallback below the camera view.
 * Camera errors are caught and displayed inline so the manual path stays usable.
 */

import { useEffect, useRef, useState } from 'react';
import { Camera, X, Keyboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface BarcodeScannerProps {
  onScan: (code: string) => void;
  onClose: () => void;
}

const SCANNER_ID = 'rms-barcode-scanner-region';

export function BarcodeScanner({ onScan, onClose }: BarcodeScannerProps) {
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [showManual, setShowManual] = useState(false);
  const scannerRef = useRef<unknown>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;

    // Dynamically import to avoid SSR issues (html5-qrcode uses window/navigator)
    import('html5-qrcode').then(({ Html5Qrcode }) => {
      const scanner = new Html5Qrcode(SCANNER_ID);
      scannerRef.current = scanner;

      scanner
        .start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 150 } },
          (decodedText) => {
            // Stop scanner immediately and fire callback
            scanner.stop().catch(() => null);
            onScan(decodedText.trim());
          },
          () => { /* ignore per-frame errors */ },
        )
        .catch((err: unknown) => {
          const msg = err instanceof Error ? err.message : String(err);
          setCameraError(msg.includes('permission')
            ? 'Camera permission denied. Use manual entry below.'
            : 'Could not start camera. Use manual entry below.');
          setShowManual(true);
        });
    }).catch(() => {
      setCameraError('Scanner library failed to load. Use manual entry below.');
      setShowManual(true);
    });

    return () => {
      const s = scannerRef.current as { stop?: () => Promise<void>; clear?: () => void } | null;
      if (s?.stop) {
        s.stop().then(() => s.clear?.()).catch(() => s.clear?.());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    const code = manualCode.trim();
    if (code) onScan(code);
  }

  return (
    <div className="space-y-4">
      {/* Camera region */}
      {!cameraError && (
        <div className="relative border border-border overflow-hidden bg-ink/90">
          <div id={SCANNER_ID} style={{ width: '100%', minHeight: 200 }} />
          <div className="absolute inset-0 pointer-events-none border-[3px] border-violet/60 m-6" />
        </div>
      )}

      {/* Camera error message */}
      {cameraError && (
        <div className="flex items-start gap-2 text-xs text-crimson bg-crimson/5 border border-crimson/20 px-3 py-2.5">
          <Camera className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          {cameraError}
        </div>
      )}

      {/* Always-visible manual fallback toggle */}
      {!showManual && !cameraError && (
        <button
          type="button"
          onClick={() => setShowManual(true)}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <Keyboard className="w-3.5 h-3.5" />
          Scan not working? Enter barcode manually
        </button>
      )}

      {/* Manual entry form */}
      {(showManual || cameraError) && (
        <form onSubmit={handleManualSubmit} className="space-y-2">
          <label className="text-xs text-muted-foreground font-medium">
            Enter barcode manually
          </label>
          <div className="flex gap-2">
            <Input
              id="manual-barcode-input"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="e.g. SKU-001"
              className="font-mono text-sm"
              autoFocus={!!cameraError}
            />
            <Button type="submit" size="sm" variant="emerald" disabled={!manualCode.trim()}>
              Lookup
            </Button>
          </div>
        </form>
      )}

      {/* Close button */}
      <Button
        id="close-barcode-scanner"
        variant="outline"
        size="sm"
        className="w-full"
        onClick={onClose}
      >
        <X className="w-3.5 h-3.5" />
        Cancel Scanner
      </Button>
    </div>
  );
}
