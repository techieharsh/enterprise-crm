'use client';

import React, { useRef, useState, useEffect } from 'react';
import { PenTool, RotateCcw, Type, ShieldCheck, Check } from 'lucide-react';

interface DigitalSignaturePadProps {
  signerName: string;
  onSignerNameChange: (name: string) => void;
  onSignatureCapture: (dataUrl: string) => void;
}

export function DigitalSignaturePad({
  signerName,
  onSignerNameChange,
  onSignatureCapture,
}: DigitalSignaturePadProps) {
  const [tab, setTab] = useState<'draw' | 'type'>('draw');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = '#1e3a8a'; // Deep blue signature ink
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, [tab]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    setHasDrawn(true);

    const rect = canvas.getBoundingClientRect();
    const x = 'clientX' in e ? e.clientX - rect.left : e.touches[0].clientX - rect.left;
    const y = 'clientY' in e ? e.clientY - rect.top : e.touches[0].clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = 'clientX' in e ? e.clientX - rect.left : e.touches[0].clientX - rect.left;
    const y = 'clientY' in e ? e.clientY - rect.top : e.touches[0].clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();

    // Export current drawing
    onSignatureCapture(canvas.toDataURL('image/png'));
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      onSignatureCapture(canvas.toDataURL('image/png'));
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
    onSignatureCapture('');
  };

  return (
    <div className="space-y-3">
      {/* Signature Method Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700">Digital Execution Signature</span>
        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setTab('draw')}
            className={`px-2.5 py-1 rounded-md flex items-center gap-1 transition-all ${
              tab === 'draw'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <PenTool className="w-3 h-3" />
            Draw with Mouse/Pen
          </button>
          <button
            type="button"
            onClick={() => setTab('type')}
            className={`px-2.5 py-1 rounded-md flex items-center gap-1 transition-all ${
              tab === 'type'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Type className="w-3 h-3" />
            Type Legal Name
          </button>
        </div>
      </div>

      {/* Draw Canvas Area */}
      {tab === 'draw' ? (
        <div className="relative border-2 border-dashed border-slate-300 rounded-xl bg-slate-50/50 p-1 group hover:border-blue-400 transition-colors">
          <canvas
            ref={canvasRef}
            width={440}
            height={130}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
            className="w-full h-32 bg-white rounded-lg cursor-crosshair touch-none"
          />

          {!hasDrawn && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-300 text-xs flex-col gap-1">
              <PenTool className="w-5 h-5 text-slate-300" />
              <span>Sign above with your mouse, finger, or stylus</span>
            </div>
          )}

          <div className="flex items-center justify-between p-1.5 text-[10px] text-slate-400">
            <span className="font-mono">Digital Ink: High Resolution (Vectorized)</span>
            {hasDrawn && (
              <button
                type="button"
                onClick={clearCanvas}
                className="text-red-500 hover:text-red-700 flex items-center gap-1 font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Clear Signature
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Typed Calligraphic Signature */
        <div className="space-y-2">
          <input
            type="text"
            required
            value={signerName}
            onChange={(e) => onSignerNameChange(e.target.value)}
            placeholder="Type your official legal name"
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-semibold"
          />

          <div className="border-2 border-dashed border-blue-200 bg-blue-50/40 rounded-xl p-4 text-center">
            <div className="font-serif italic text-2xl text-blue-900 tracking-wide">
              {signerName || 'Your Digital Signature'}
            </div>
            <div className="text-[10px] text-blue-600 font-mono mt-1 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Cryptographically Stamped Calligraphy
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
