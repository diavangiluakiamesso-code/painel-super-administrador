import React, { useState, useEffect, useRef } from 'react';
import { AppEvent, Guest, Table } from '../types';
import { 
  QrCode, 
  Camera, 
  Smartphone, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  ArrowLeft, 
  Search, 
  List, 
  Clock, 
  ShieldAlert, 
  UserCheck 
} from 'lucide-react';

interface PorterAppProps {
  event: AppEvent;
  guests: Guest[];
  tables: Table[];
  onUpdateGuests: (updatedGuests: Guest[]) => void;
  onBackToAdmin: () => void;
}

export default function PorterApp({
  event,
  guests,
  tables,
  onUpdateGuests,
  onBackToAdmin
}: PorterAppProps) {
  const [manualCode, setManualCode] = useState('');
  const [scanResult, setScanResult] = useState<{
    status: 'idle' | 'success' | 'double_entry' | 'invalid' | 'unconfirmed';
    guestName?: string;
    tableId?: string | null;
    companionsCount?: number;
    checkedInAt?: string | null;
    notes?: string;
  }>({ status: 'idle' });

  // Camera simulation state
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // List of guests belonging to this event for quick-select scanning
  const eventGuests = guests.filter(g => g.eventId === event.id);
  const confirmedGuests = eventGuests.filter(g => g.status === 'confirmado');
  const checkedInCount = eventGuests.filter(g => g.checkedIn).length;
  const totalExpected = confirmedGuests.length + confirmedGuests.reduce((acc, g) => acc + g.companionsCount, 0);
  const currentCheckedInTotal = eventGuests.filter(g => g.checkedIn).reduce((acc, g) => acc + 1 + g.companionsCount, 0);

  // Sound cues simulation (visual flashes)
  const [soundFlash, setSoundFlash] = useState<'success' | 'error' | null>(null);

  const triggerSoundFlash = (type: 'success' | 'error') => {
    setSoundFlash(type);
    setTimeout(() => setSoundFlash(null), 1000);
  };

  // Start real camera streams
  const startCamera = async () => {
    setCameraError(null);
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.warn('Webcam permission denied or unavailable', err);
      setCameraError('Câmara física inacessível (a correr em sandbox ou permissão negada). Use o simulador rápido abaixo!');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Check-In Logic
  const handleCheckInCode = (code: string) => {
    if (!code) return;
    const cleanCode = code.trim().toUpperCase();
    
    // Find guest
    const guest = eventGuests.find(g => g.qrCode.toUpperCase() === cleanCode);

    if (!guest) {
      triggerSoundFlash('error');
      setScanResult({ status: 'invalid' });
      return;
    }

    if (guest.status !== 'confirmado' && guest.status !== 'presente') {
      triggerSoundFlash('error');
      setScanResult({ 
        status: 'unconfirmed',
        guestName: guest.name
      });
      return;
    }

    if (guest.checkedIn) {
      // Already checked in! Prevent double entry
      triggerSoundFlash('error');
      setScanResult({
        status: 'double_entry',
        guestName: guest.name,
        checkedInAt: guest.checkedInAt,
        tableId: guest.tableId,
        companionsCount: guest.companionsCount,
        notes: guest.notes
      });
      return;
    }

    // Successful check-in!
    const updatedGuests = guests.map(g => {
      if (g.id === guest.id) {
        return {
          ...g,
          checkedIn: true,
          checkedInAt: new Date().toISOString(),
          status: 'presente' as const
        };
      }
      return g;
    });

    onUpdateGuests(updatedGuests);
    triggerSoundFlash('success');
    
    setScanResult({
      status: 'success',
      guestName: guest.name,
      tableId: guest.tableId,
      companionsCount: guest.companionsCount,
      notes: guest.notes
    });

    setManualCode('');
  };

  // Force Admin Override for double entries
  const handleForceAdminOverride = (guestName: string) => {
    const guest = eventGuests.find(g => g.name === guestName);
    if (!guest) return;

    const updatedGuests = guests.map(g => {
      if (g.id === guest.id) {
        return {
          ...g,
          checkedIn: true,
          checkedInAt: new Date().toISOString(), // refresh entry time
          status: 'presente' as const
        };
      }
      return g;
    });

    onUpdateGuests(updatedGuests);
    triggerSoundFlash('success');
    
    setScanResult({
      status: 'success',
      guestName: guest.name,
      tableId: guest.tableId,
      companionsCount: guest.companionsCount,
      notes: `${guest.notes || ''} (Entrada especial forçada pelo Admin)`
    });
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col justify-between font-sans relative overflow-hidden animate-fade-in">
      
      {/* Sound effect simulation visual flashes */}
      {soundFlash === 'success' && (
        <div className="absolute inset-0 bg-emerald-500/25 pointer-events-none z-50 animate-ping" />
      )}
      {soundFlash === 'error' && (
        <div className="absolute inset-0 bg-rose-500/25 pointer-events-none z-50 animate-ping" />
      )}

      {/* Top Header */}
      <div className="bg-zinc-900 border-b border-zinc-800 p-4 flex justify-between items-center z-10">
        <div className="flex items-center gap-3">
          <Smartphone className="w-5 h-5 text-emerald-400" />
          <div>
            <h1 className="text-sm font-bold tracking-tight">{event.name}</h1>
            <span className="text-[10px] font-mono text-zinc-400">Aplicação Portaria Gatekeeper</span>
          </div>
        </div>
        <button
          onClick={() => {
            stopCamera();
            onBackToAdmin();
          }}
          className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
        >
          Sair da Portaria
        </button>
      </div>

      {/* Main Handset Display Shell */}
      <div className="flex-1 max-w-md w-full mx-auto p-4 flex flex-col justify-between gap-6 overflow-y-auto">
        
        {/* Cam Finder Viewport */}
        <div className="bg-zinc-900 border-2 border-zinc-800 rounded-3xl overflow-hidden relative h-56 flex items-center justify-center group shadow-2xl">
          {isCameraActive && !cameraError ? (
            <video 
              ref={videoRef} 
              className="w-full h-full object-cover"
              playsInline
              muted
            />
          ) : (
            <div className="text-center p-4 space-y-2">
              <Camera className="w-10 h-10 text-zinc-700 mx-auto animate-pulse" />
              <p className="text-xs text-zinc-500">Câmara de Leitura Desativada</p>
              <button
                onClick={startCamera}
                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold rounded-lg cursor-pointer"
              >
                Ativar Câmara de Dispositivo
              </button>
            </div>
          )}

          {cameraError && (
            <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center space-y-2">
              <ShieldAlert className="w-8 h-8 text-amber-500" />
              <p className="text-[10px] text-zinc-300 leading-relaxed">{cameraError}</p>
              <button
                onClick={() => setCameraError(null)}
                className="text-[9px] font-mono text-zinc-400 underline hover:text-white"
              >
                Ignorar aviso
              </button>
            </div>
          )}

          {/* Glowing scanner overlays */}
          <div className="absolute inset-y-0 inset-x-12 border-l border-r border-emerald-500/20 pointer-events-none" />
          <div className="absolute inset-x-0 inset-y-10 border-t border-b border-emerald-500/20 pointer-events-none" />
          <div className="absolute top-1/2 left-0 w-full h-0.5 bg-emerald-500/45 animate-bounce shadow-emerald-500 shadow-md pointer-events-none" />
        </div>

        {/* Scan Actions / Quick-Scan Tool */}
        <div className="space-y-4">
          
          {/* Quick-Scan simulator - VERY HELPFUL FOR DEMO */}
          <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl space-y-2.5">
            <span className="text-[9px] font-mono uppercase text-zinc-500 tracking-wider flex items-center gap-1">
              <List className="w-3.5 h-3.5 text-emerald-500" />
              Simulador Rápido de Disparadores (Escolha para Testar)
            </span>

            <div className="grid grid-cols-1 gap-2">
              {confirmedGuests.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-2">Nenhum convidado confirmado registado para testar.</p>
              ) : (
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {confirmedGuests.slice(0, 5).map(gst => (
                    <button
                      key={gst.id}
                      onClick={() => {
                        setManualCode(gst.qrCode);
                        handleCheckInCode(gst.qrCode);
                      }}
                      className="px-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-750 text-[10px] font-semibold rounded-lg text-zinc-200 border border-zinc-700 whitespace-nowrap cursor-pointer transition-all hover:border-emerald-500/50"
                    >
                      Scan {gst.name} ({gst.qrCode})
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Alphanumeric Search manual bar */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleCheckInCode(manualCode);
            }} 
            className="flex gap-2"
          >
            <input
              type="text"
              placeholder="Inserir ID do QR Code manualmente..."
              value={manualCode}
              onChange={e => setManualCode(e.target.value)}
              className="flex-1 bg-zinc-900 border border-zinc-800 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 uppercase tracking-wider font-mono text-zinc-100"
            />
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 rounded-xl cursor-pointer transition-colors"
            >
              Check-In
            </button>
          </form>

          {/* DYNAMIC SCANNED REPORT PANEL */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 min-h-[160px] flex flex-col justify-center">
            
            {/* IDLE state */}
            {scanResult.status === 'idle' && (
              <div className="text-center space-y-1.5 py-6">
                <QrCode className="w-8 h-8 text-zinc-700 mx-auto" />
                <h3 className="font-semibold text-xs text-zinc-400">Aguardando Leitura de Código</h3>
                <p className="text-[10px] text-zinc-500 max-w-xs mx-auto">Aponte a câmara para um QR Code do convite ou selecione um convidado para simular o check-in.</p>
              </div>
            )}

            {/* AUTHORIZED success state */}
            {scanResult.status === 'success' && (
              <div className="space-y-3 animate-scale-up text-center">
                <div className="inline-flex p-2.5 bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/25">
                  <CheckCircle className="w-8 h-8" />
                </div>
                
                <div className="space-y-1">
                  <span className="text-[9px] uppercase tracking-widest font-mono font-bold text-emerald-400 block">Entrada Autorizada</span>
                  <h4 className="font-bold text-lg text-white">{scanResult.guestName}</h4>
                  
                  <div className="flex justify-center gap-4 text-xs font-semibold text-zinc-300 pt-1">
                    <span className="bg-zinc-850 px-2 py-0.5 rounded border border-zinc-800">
                      Mesa: {scanResult.tableId ? event.id === 'ev-1' && scanResult.tableId === 'tbl-1' ? 'Mesa 01 (Família)' : event.id === 'ev-1' && scanResult.tableId === 'tbl-2' ? 'Mesa 02 (Amigos)' : scanResult.tableId : 'Sem Mesa Atribuída'}
                    </span>
                    <span className="bg-zinc-850 px-2 py-0.5 rounded border border-zinc-800">
                      Pessoas: {1 + (scanResult.companionsCount || 0)}
                    </span>
                  </div>

                  {scanResult.notes && (
                    <p className="text-[10px] text-zinc-400 bg-zinc-950/40 p-1.5 rounded border border-zinc-850 max-w-xs mx-auto mt-2 italic">
                      Obs: {scanResult.notes}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* DOUBLE ENTRY REJECTED state */}
            {scanResult.status === 'double_entry' && (
              <div className="space-y-3 animate-scale-up text-center">
                <div className="inline-flex p-2.5 bg-rose-500/10 text-rose-400 rounded-full border border-rose-500/25">
                  <XCircle className="w-8 h-8 animate-pulse" />
                </div>

                <div className="space-y-1">
                  <span className="text-[9px] uppercase tracking-widest font-mono font-bold text-rose-400 block">QR Code Já Utilizado</span>
                  <h4 className="font-bold text-base text-white">{scanResult.guestName}</h4>
                  <p className="text-[10px] text-rose-400 leading-relaxed max-w-xs mx-auto">
                    Entrada registada às {new Date(scanResult.checkedInAt || '').toLocaleTimeString('pt-PT')}. Segunda entrada bloqueada.
                  </p>

                  <div className="pt-3 flex justify-center">
                    <button
                      type="button"
                      onClick={() => handleForceAdminOverride(scanResult.guestName || '')}
                      className="px-3 py-1.5 bg-rose-950 hover:bg-rose-900 border border-rose-800 text-[10px] font-bold text-rose-300 rounded-lg cursor-pointer"
                    >
                      Autorizar Entrada Especial (Admin)
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* INVALID QR CODE state */}
            {scanResult.status === 'invalid' && (
              <div className="space-y-2 animate-scale-up text-center py-4">
                <div className="inline-flex p-2.5 bg-rose-500/10 text-rose-400 rounded-full border border-rose-500/25">
                  <ShieldAlert className="w-8 h-8" />
                </div>
                <h4 className="font-bold text-sm text-rose-400 uppercase tracking-wider font-mono">Código Inválido</h4>
                <p className="text-[10px] text-zinc-400 max-w-xs mx-auto">Este QR Code não foi gerado pelo sistema e não pertence a nenhum convidado deste evento.</p>
              </div>
            )}

            {/* UNCONFIRMED GUEST state */}
            {scanResult.status === 'unconfirmed' && (
              <div className="space-y-2 animate-scale-up text-center py-4">
                <div className="inline-flex p-2.5 bg-amber-500/10 text-amber-400 rounded-full border border-amber-500/25">
                  <AlertTriangle className="w-8 h-8" />
                </div>
                <h4 className="font-bold text-sm text-amber-400 uppercase tracking-wider font-mono">Presença Não Confirmada</h4>
                <p className="text-xs text-white font-semibold">{scanResult.guestName}</p>
                <p className="text-[10px] text-zinc-400 max-w-xs mx-auto">Este convidado está na lista mas recusou o convite ou ainda se encontra em estado pendente.</p>
              </div>
            )}

          </div>

          {/* Quick Realtime stats counters */}
          <div className="grid grid-cols-2 gap-3 bg-zinc-900 border border-zinc-800 p-4 rounded-2xl">
            <div className="text-center border-r border-zinc-800/80">
              <span className="text-[9px] text-zinc-500 uppercase block font-mono">Presentes no Local</span>
              <p className="text-lg font-bold text-emerald-400">{currentCheckedInTotal} <span className="text-xs text-zinc-500 font-normal">/ {totalExpected}</span></p>
            </div>
            <div className="text-center">
              <span className="text-[9px] text-zinc-500 uppercase block font-mono">Ainda por Chegar</span>
              <p className="text-lg font-bold text-zinc-300">{totalExpected - currentCheckedInTotal}</p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
