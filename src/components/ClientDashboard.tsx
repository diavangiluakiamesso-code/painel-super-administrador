import React, { useState, useEffect } from 'react';
import { AppEvent, Guest, Table, ReminderConfig, WhatsAppLog, FinancialRecord, PresentItem, FAQItem, ProgramItem } from '../types';
import { 
  Users, 
  CheckCircle, 
  QrCode, 
  Clock, 
  Palette, 
  Layers, 
  HelpCircle, 
  Plus, 
  Search, 
  Trash2, 
  Send, 
  MessageSquare, 
  FileText, 
  TrendingUp, 
  DollarSign, 
  Image as ImageIcon,
  Heart,
  UserCheck,
  Smartphone,
  Check,
  ChevronRight,
  UserPlus,
  Upload,
  Download,
  ShieldAlert,
  Sparkles,
  Lock,
  Unlock,
  Camera,
  RefreshCw,
  X,
  Maximize2,
  Edit2,
  Globe,
  Cloud
} from 'lucide-react';
import { generateId, generateQRCodeValue, compressImage } from '../mockData';
import { 
  initAuth, 
  googleSignIn, 
  googleSignOut, 
  createFolderInDrive, 
  uploadFileToDrive, 
  listCSVFiles, 
  downloadFileContent, 
  base64ToBlob 
} from '../googleDriveService';
import { User } from 'firebase/auth';

interface ClientDashboardProps {
  event: AppEvent;
  guests: Guest[];
  tables: Table[];
  reminders: ReminderConfig[];
  whatsAppLogs: WhatsAppLog[];
  onUpdateEvent: (updatedEvent: AppEvent) => void;
  onUpdateGuests: (updatedGuests: Guest[]) => void;
  onUpdateTables: (updatedTables: Table[]) => void;
  onUpdateReminders: (updatedReminders: ReminderConfig[]) => void;
  onAddWhatsAppLog: (log: WhatsAppLog) => void;
  onBackToAdmin: () => void;
}

export default function ClientDashboard({
  event,
  guests,
  tables,
  reminders,
  whatsAppLogs,
  onUpdateEvent,
  onUpdateGuests,
  onUpdateTables,
  onUpdateReminders,
  onAddWhatsAppLog,
  onBackToAdmin
}: ClientDashboardProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'appearance' | 'guests' | 'tables' | 'reminders' | 'gifts' | 'finances' | 'scan' | 'google_drive'>('dashboard');
  
  // Google Drive Integration States
  const [gDriveUser, setGDriveUser] = useState<User | null>(null);
  const [gDriveToken, setGDriveToken] = useState<string | null>(null);
  const [gDriveLoading, setGDriveLoading] = useState<boolean>(false);
  const [gDriveFiles, setGDriveFiles] = useState<any[]>([]);
  const [selectedCSVFileId, setSelectedCSVFileId] = useState<string>('');
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [syncingGallery, setSyncingGallery] = useState<boolean>(false);
  const [syncingGalleryProgress, setSyncingGalleryProgress] = useState<string>('');

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGDriveUser(user);
        setGDriveToken(token);
        // If logged in, fetch files in background
        fetchDriveCSVFiles(token);
      },
      () => {
        setGDriveUser(null);
        setGDriveToken(null);
      }
    );
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const fetchDriveCSVFiles = async (token: string) => {
    try {
      const files = await listCSVFiles(token);
      setGDriveFiles(files);
      if (files.length > 0) {
        setSelectedCSVFileId(files[0].id);
      }
    } catch (err) {
      console.error("Error fetching CSV files from Drive:", err);
    }
  };

  // 1. Google Sign In
  const handleGDriveSignIn = async () => {
    setGDriveLoading(true);
    try {
      const res = await googleSignIn();
      if (res) {
        setGDriveUser(res.user);
        setGDriveToken(res.accessToken);
        triggerToast("✓ Conectado ao Google Drive com sucesso!");
        fetchDriveCSVFiles(res.accessToken);
      }
    } catch (err) {
      console.error(err);
      triggerToast("Erro ao conectar ao Google Drive.");
    } finally {
      setGDriveLoading(false);
    }
  };

  // 2. Google Sign Out
  const handleGDriveSignOut = async () => {
    setGDriveLoading(true);
    try {
      await googleSignOut();
      setGDriveUser(null);
      setGDriveToken(null);
      setGDriveFiles([]);
      triggerToast("✓ Desconectado do Google Drive.");
    } catch (err) {
      console.error(err);
      triggerToast("Erro ao desconectar.");
    } finally {
      setGDriveLoading(false);
    }
  };

  // 3. Export full event backup JSON to Google Drive
  const handleGDriveExportBackup = async () => {
    if (!gDriveToken) return;
    setGDriveLoading(true);
    try {
      const backupData = {
        exportedAt: new Date().toISOString(),
        event,
        guests,
        tables,
        reminders
      };
      const jsonString = JSON.stringify(backupData, null, 2);
      
      // Step A: Create or find the folder
      const folderId = await createFolderInDrive(gDriveToken, "EventHub Backups");
      
      // Step B: Upload file
      const dateStr = new Date().toISOString().split('T')[0];
      const fileName = `eventhub-${event.subdomain}-backup-${dateStr}.json`;
      
      await uploadFileToDrive(gDriveToken, fileName, 'application/json', jsonString, folderId);
      triggerToast(`✓ Backup completo guardado em 'EventHub Backups/${fileName}'!`);
    } catch (err: any) {
      console.error(err);
      triggerToast(`Erro ao guardar backup: ${err.message || err}`);
    } finally {
      setGDriveLoading(false);
    }
  };

  // 4. Export guests CSV to Google Drive
  const handleGDriveExportCSV = async () => {
    if (!gDriveToken) return;
    setGDriveLoading(true);
    try {
      // Build CSV headers & content in Portuguese UTF-8
      const headers = ['Nome', 'Telefone', 'Email', 'Grupo', 'Acompanhantes', 'Mesa', 'Estado', 'Codigo QR', 'Presenca', 'Hora Entrada', 'Notas'];
      const rows = guests.map(g => [
        g.name,
        g.phone,
        g.email,
        g.group,
        g.companionsCount,
        g.tableId || 'Nenhuma',
        g.status,
        g.qrCode,
        g.checkedIn ? 'Presente' : 'Ausente',
        g.checkedInAt || 'N/A',
        g.notes || ''
      ]);
      
      // Build CSV string with semicolon delimiters
      const csvContent = [
        headers.join(';'),
        ...rows.map(r => r.map(val => `"${String(val).replace(/"/g, '""')}"`).join(';'))
      ].join('\n');
      
      // Step A: Create or find the folder
      const folderId = await createFolderInDrive(gDriveToken, "EventHub Backups");
      
      // Step B: Upload CSV file
      const dateStr = new Date().toISOString().split('T')[0];
      const fileName = `eventhub-${event.subdomain}-convidados-${dateStr}.csv`;
      
      await uploadFileToDrive(gDriveToken, fileName, 'text/csv', "\ufeff" + csvContent, folderId); // \ufeff added for Excel UTF-8
      
      triggerToast(`✓ Convidados exportados para 'EventHub Backups/${fileName}'!`);
      // Refresh the list of CSVs
      fetchDriveCSVFiles(gDriveToken);
    } catch (err: any) {
      console.error(err);
      triggerToast(`Erro ao exportar CSV: ${err.message || err}`);
    } finally {
      setGDriveLoading(false);
    }
  };

  // 5. Sync media gallery to Google Drive
  const handleGDriveSyncGallery = async () => {
    if (!gDriveToken || !event.gallery || event.gallery.length === 0) {
      triggerToast("Nenhuma foto ou vídeo na galeria para sincronizar.");
      return;
    }
    
    // Explicit user confirmation before bulk upload
    const confirmed = window.confirm(
      `Deseja sincronizar ${event.gallery.length} mídias da galeria com o seu Google Drive?`
    );
    if (!confirmed) return;

    setSyncingGallery(true);
    try {
      const folderName = `EventHub - ${event.name} - Galeria`;
      setSyncingGalleryProgress(`A criar/procurar pasta '${folderName}' no Google Drive...`);
      
      const folderId = await createFolderInDrive(gDriveToken, folderName);
      
      let count = 0;
      for (const item of event.gallery) {
        count++;
        setSyncingGalleryProgress(`A enviar arquivo ${count} de ${event.gallery.length}: ${item.caption || 'Sem titulo'}...`);
        
        const fileName = `${item.caption || 'media'}-${item.id}.jpg`; // Default to jpg
        
        let blob: Blob;
        if (item.url.startsWith('data:')) {
          blob = base64ToBlob(item.url);
        } else {
          try {
            const fetchRes = await fetch(item.url);
            blob = await fetchRes.blob();
          } catch (e) {
            console.warn("Could not fetch remote URL, creating mock text metadata for backup:", e);
            blob = new Blob([`Visualização externa: ${item.url}`], { type: 'text/plain' });
          }
        }
        
        await uploadFileToDrive(gDriveToken, fileName, blob.type || 'image/jpeg', blob, folderId);
      }
      
      triggerToast(`✓ ${event.gallery.length} mídias sincronizadas com sucesso para o Drive!`);
    } catch (err: any) {
      console.error(err);
      triggerToast(`Erro na sincronização de galeria: ${err.message || err}`);
    } finally {
      setSyncingGallery(false);
      setSyncingGalleryProgress('');
    }
  };

  // 6. Import Guests from Google Drive CSV
  const handleGDriveImportGuests = async () => {
    if (!gDriveToken || !selectedCSVFileId) {
      triggerToast("Selecione um ficheiro CSV para importar.");
      return;
    }

    const confirmed = window.confirm(
      importMode === 'replace' 
        ? "Tem a certeza que deseja SUBSTITUIR todos os seus convidados atuais por estes do ficheiro CSV do Google Drive? Esta ação é irreversível."
        : "Deseja adicionar os convidados do ficheiro CSV aos seus convidados atuais?"
    );
    
    if (!confirmed) return;

    setGDriveLoading(true);
    try {
      const csvText = await downloadFileContent(gDriveToken, selectedCSVFileId);
      
      // Parse CSV (semicolon or comma delimited)
      const lines = csvText.split(/\r?\n/);
      if (lines.length < 2) {
        throw new Error("O ficheiro CSV selecionado está vazio ou mal formatado.");
      }

      // Detect separator (semicolon or comma)
      const firstLine = lines[0];
      const sep = firstLine.includes(';') ? ';' : ',';
      
      const headers = firstLine.split(sep).map(h => h.trim().replace(/^"|"$/g, '').toLowerCase());
      
      // Map columns
      const nameIdx = headers.findIndex(h => h.includes('nome') || h.includes('name'));
      const phoneIdx = headers.findIndex(h => h.includes('tel') || h.includes('fone') || h.includes('phone'));
      const emailIdx = headers.findIndex(h => h.includes('mail'));
      const groupIdx = headers.findIndex(h => h.includes('grupo') || h.includes('group'));
      const compIdx = headers.findIndex(h => h.includes('comp') || h.includes('acompanhante') || h.includes('extra'));
      const tableIdx = headers.findIndex(h => h.includes('mesa') || h.includes('table'));
      const statusIdx = headers.findIndex(h => h.includes('estado') || h.includes('status'));
      const notesIdx = headers.findIndex(h => h.includes('nota'));

      if (nameIdx === -1) {
        throw new Error("Não foi possível encontrar a coluna 'Nome' no CSV. Certifique-se de que o cabeçalho possui o campo 'Nome'.");
      }

      const importedGuests: Guest[] = [];

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        // Smart split taking into account quotes
        const parts: string[] = [];
        let currentPart = '';
        let insideQuotes = false;
        for (let charIdx = 0; charIdx < line.length; charIdx++) {
          const char = line[charIdx];
          if (char === '"') {
            insideQuotes = !insideQuotes;
          } else if (char === sep && !insideQuotes) {
            parts.push(currentPart.trim());
            currentPart = '';
          } else {
            currentPart += char;
          }
        }
        parts.push(currentPart.trim());

        // Process fields
        const name = parts[nameIdx]?.replace(/^"|"$/g, '') || '';
        if (!name) continue;

        const phone = phoneIdx !== -1 ? parts[phoneIdx]?.replace(/^"|"$/g, '') || '+351 900 000 000' : '+351 900 000 000';
        const email = emailIdx !== -1 ? parts[emailIdx]?.replace(/^"|"$/g, '') || 'convidado@email.com' : 'convidado@email.com';
        const group = groupIdx !== -1 ? parts[groupIdx]?.replace(/^"|"$/g, '') || 'Amigos' : 'Amigos';
        const companionsCount = compIdx !== -1 ? Number(parts[compIdx]) || 0 : 0;
        const tableId = tableIdx !== -1 ? parts[tableIdx]?.replace(/^"|"$/g, '') || null : null;
        
        let status: 'confirmado' | 'pendente' | 'recusado' | 'presente' = 'pendente';
        if (statusIdx !== -1) {
          const rawStatus = parts[statusIdx]?.replace(/^"|"$/g, '').toLowerCase() || '';
          if (rawStatus.includes('conf') || rawStatus.includes('yes') || rawStatus.includes('sim')) {
            status = 'confirmado';
          } else if (rawStatus.includes('rec') || rawStatus.includes('no') || rawStatus.includes('nao') || rawStatus.includes('não')) {
            status = 'recusado';
          } else if (rawStatus.includes('pres') || rawStatus.includes('here') || rawStatus.includes('in')) {
            status = 'presente';
          }
        }
        
        const notes = notesIdx !== -1 ? parts[notesIdx]?.replace(/^"|"$/g, '') || '' : '';

        importedGuests.push({
          id: generateId('g') + '-' + Math.floor(Math.random() * 10000),
          eventId: event.id,
          name,
          phone,
          email,
          group,
          companionsCount,
          tableId,
          status,
          qrCode: generateQRCodeValue(),
          checkedIn: status === 'presente',
          checkedInAt: status === 'presente' ? new Date().toISOString() : null,
          checkedOut: false,
          checkedOutAt: null,
          notes
        });
      }

      if (importedGuests.length === 0) {
        throw new Error("Nenhum convidado válido encontrado no CSV.");
      }

      if (importMode === 'replace') {
        onUpdateGuests(importedGuests);
      } else {
        onUpdateGuests([...guests, ...importedGuests]);
      }

      triggerToast(`✓ ${importedGuests.length} convidados importados com sucesso do Google Drive!`);
    } catch (err: any) {
      console.error(err);
      triggerToast(`Erro ao importar convidados: ${err.message || err}`);
    } finally {
      setGDriveLoading(false);
    }
  };
  
  // Local state for forms and additions
  const [guestSearch, setGuestSearch] = useState('');
  const [guestGroupFilter, setGuestGroupFilter] = useState('todos');
  const [guestStatusFilter, setGuestStatusFilter] = useState('todos');

  // Interactive Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Connection & Offline Memory state
  const [isOnline, setIsOnline] = useState(() => typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [selectedLightboxItem, setSelectedLightboxItem] = useState<any | null>(null);

  React.useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      triggerToast('✓ Ligação à Internet restabelecida! Sincronização automática ativa.');
    };
    const handleOffline = () => {
      setIsOnline(false);
      triggerToast('⚠️ Modo Offline Ativo. Todas as alterações serão guardadas localmente na memória do navegador.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleExportBackup = () => {
    try {
      const data = {
        events: localStorage.getItem('eventhub_events'),
        guests: localStorage.getItem('eventhub_guests'),
        tables: localStorage.getItem('eventhub_tables'),
        reminders: localStorage.getItem('eventhub_reminders'),
        whatsapp_logs: localStorage.getItem('eventhub_whatsapp_logs'),
        exportDate: new Date().toISOString()
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `eventhub-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      triggerToast('✓ Cópia de segurança exportada com sucesso!');
    } catch (err) {
      console.error(err);
      triggerToast('Erro ao exportar cópia de segurança.');
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.events) localStorage.setItem('eventhub_events', parsed.events);
        if (parsed.guests) localStorage.setItem('eventhub_guests', parsed.guests);
        if (parsed.tables) localStorage.setItem('eventhub_tables', parsed.tables);
        if (parsed.reminders) localStorage.setItem('eventhub_reminders', parsed.reminders);
        if (parsed.whatsapp_logs) localStorage.setItem('eventhub_whatsapp_logs', parsed.whatsapp_logs);

        triggerToast('✓ Cópia de segurança restaurada com sucesso! A recarregar...');
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } catch (err) {
        console.error(err);
        triggerToast('❌ Erro: Ficheiro de cópia de segurança inválido.');
      }
    };
    reader.readAsText(file);
  };

  // QR Scan Check-in State
  const [qrScanInput, setQrScanInput] = useState('');
  const [scanResult, setScanResult] = useState<{
    status: 'success' | 'blocked' | 'not_found' | 'idle';
    guestId?: string;
    guestName?: string;
    checkedInAt?: string;
    companions?: number;
    table?: string;
    errorMsg?: string;
  }>({ status: 'idle' });
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLocked, setCameraLocked] = useState(false);
  const [streamRef, setStreamRef] = useState<MediaStream | null>(null);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);

  const startCamera = async () => {
    try {
      setCameraActive(true);
      setCameraLocked(false);
      setScanResult({ status: 'idle' });
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setStreamRef(stream);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(e => console.log('Video play error:', e));
        }
      }, 300);
    } catch (err) {
      console.error('Erro ao aceder à câmara:', err);
      triggerToast('Aviso: Permissão de câmara não concedida ou bloqueada. Use a simulação ao lado.');
    }
  };

  const stopCamera = () => {
    if (streamRef) {
      streamRef.getTracks().forEach(track => track.stop());
      setStreamRef(null);
    }
    setCameraActive(false);
    setCameraLocked(false);
  };

  const handleProcessQRCode = (scannedCode: string) => {
    const code = scannedCode.trim().toUpperCase();
    if (!code) return;

    // Find guest in current event
    const guest = eventGuests.find(g => g.qrCode.toUpperCase() === code);

    if (!guest) {
      setScanResult({
        status: 'not_found',
        errorMsg: `O QR Code "${code}" não pertence a nenhum convidado registado para este evento.`
      });
      setCameraLocked(true);
      triggerToast('❌ QR Code inválido!');
      return;
    }

    if (guest.checkedIn) {
      // BLOCKED! Second entry attempt
      setScanResult({
        status: 'blocked',
        guestId: guest.id,
        guestName: guest.name,
        checkedInAt: guest.checkedInAt || new Date().toISOString(),
        companions: guest.companionsCount,
        table: tables.find(t => t.id === guest.tableId)?.name || 'Sem mesa alocada'
      });
      setCameraLocked(true);
      triggerToast('❌ Entrada Bloqueada! QR Code já utilizado.');
    } else {
      // SUCCESSFUL CHECK-IN
      const nowStr = new Date().toISOString();
      const updated = guests.map(g => {
        if (g.id === guest.id) {
          return {
            ...g,
            checkedIn: true,
            checkedInAt: nowStr,
            status: 'presente' as const
          };
        }
        return g;
      });
      onUpdateGuests(updated);

      setScanResult({
        status: 'success',
        guestId: guest.id,
        guestName: guest.name,
        checkedInAt: nowStr,
        companions: guest.companionsCount,
        table: tables.find(t => t.id === guest.tableId)?.name || 'Sem mesa alocada'
      });
      setCameraLocked(true);
      triggerToast(`✓ Check-in efetuado: ${guest.name}!`);
    }
  };

  // Calculations for this specific event
  const eventGuests = guests.filter(g => g.eventId === event.id);
  const totalGuests = eventGuests.length;
  const confirmedGuests = eventGuests.filter(g => g.status === 'confirmado');
  const totalConfirmedCount = confirmedGuests.length;
  const totalCompanionsCount = confirmedGuests.reduce((acc, g) => acc + g.companionsCount, 0);
  const totalExpectedPeopleCount = totalConfirmedCount + totalCompanionsCount;

  const totalCheckedIn = eventGuests.filter(g => g.checkedIn).length;
  const checkedInCompanions = eventGuests.filter(g => g.checkedIn).reduce((acc, g) => acc + g.companionsCount, 0);
  const totalPresentCount = totalCheckedIn + checkedInCompanions;

  const totalAbsentCount = totalExpectedPeopleCount - totalPresentCount;
  const pendingCount = eventGuests.filter(g => g.status === 'pendente').length;
  const declinedCount = eventGuests.filter(g => g.status === 'recusado').length;

  const eventTables = tables.filter(t => t.eventId === event.id);
  const eventReminders = reminders.filter(r => r.eventId === event.id);
  const eventLogs = whatsAppLogs.filter(wl => wl.eventId === event.id);

  // Filtered Guests
  const filteredGuests = eventGuests.filter(g => {
    const matchesSearch = g.name.toLowerCase().includes(guestSearch.toLowerCase()) || 
                          g.phone.includes(guestSearch) || 
                          g.email.toLowerCase().includes(guestSearch.toLowerCase());
    const matchesGroup = guestGroupFilter === 'todos' || g.group === guestGroupFilter;
    const matchesStatus = guestStatusFilter === 'todos' || 
                          (guestStatusFilter === 'confirmado' && g.status === 'confirmado') ||
                          (guestStatusFilter === 'pendente' && g.status === 'pendente') ||
                          (guestStatusFilter === 'recusado' && g.status === 'recusado') ||
                          (guestStatusFilter === 'checkedIn' && g.checkedIn);
    return matchesSearch && matchesGroup && matchesStatus;
  });

  // Unique groups for filtering
  const groupsList = Array.from(new Set(eventGuests.map(g => g.group).filter(Boolean)));

  // Appearance Form
  const [appearanceForm, setAppearanceForm] = useState({
    name: event.name,
    story: event.story,
    date: event.date,
    time: event.time,
    location: event.location,
    mapsUrl: event.mapsUrl || '',
    dressCode: event.dressCode || '',
    themeColor: event.themeColor,
    fontFamily: event.fontFamily,
    hashtag: event.hashtag || '',
    contact: event.contact,
    videoUrl: event.videoUrl || '',
    musicUrl: event.musicUrl || '',
    logoUrl: event.logoUrl,
    coverUrl: event.coverUrl,
    subdomain: event.subdomain
  });

  const handleSaveAppearance = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateEvent({
      ...event,
      ...appearanceForm
    });
    triggerToast('✓ Aparência e informações do evento atualizadas com sucesso!');
  };

  // Gallery Media Upload form states
  const [galleryUrl, setGalleryUrl] = useState('');
  const [galleryType, setGalleryType] = useState<'image' | 'video'>('image');
  const [galleryAuthor, setGalleryAuthor] = useState('');
  const [galleryCaption, setGalleryCaption] = useState('');

  const handleAddMediaToGallery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!galleryUrl) return;

    const newItem = {
      id: generateId('g'),
      url: galleryUrl,
      type: galleryType,
      caption: galleryCaption || '',
      author: galleryAuthor || 'Anfitrião',
      createdAt: new Date().toISOString()
    };

    onUpdateEvent({
      ...event,
      gallery: [...(event.gallery || []), newItem]
    });

    setGalleryUrl('');
    setGalleryCaption('');
    setGalleryAuthor('');
    triggerToast(`✓ ${galleryType === 'video' ? 'Vídeo' : 'Foto'} adicionada à galeria do evento!`);
  };

  const handleDeleteMediaFromGallery = (mediaId: string) => {
    onUpdateEvent({
      ...event,
      gallery: (event.gallery || []).filter(item => item.id !== mediaId)
    });
    triggerToast('✓ Item removido da galeria!');
  };

  const handleMultipleFilesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const loadedItems: any[] = [];
    let processedCount = 0;

    const fileArray = Array.from(files) as File[];
    fileArray.forEach((file, index) => {
      const isVideo = file.type.startsWith('video/');
      const detectedType: 'image' | 'video' = isVideo ? 'video' : 'image';

      compressImage(file, 800, 800, 0.75)
        .then(compressedUrl => {
          loadedItems.push({
            id: generateId('g') + '-' + index + '-' + Math.floor(Math.random() * 1000),
            url: compressedUrl,
            type: detectedType,
            caption: file.name.split('.')[0] || '',
            author: galleryAuthor || 'Anfitrião',
            createdAt: new Date().toISOString()
          });
        })
        .catch(err => {
          console.error("Error processing file:", err);
        })
        .finally(() => {
          processedCount++;
          if (processedCount === files.length) {
            onUpdateEvent({
              ...event,
              gallery: [...(event.gallery || []), ...loadedItems]
            });
            triggerToast(`✓ ${files.length} mídias carregadas e otimizadas com sucesso!`);
          }
        });
    });
  };

  // Guest Form
  const [newGuest, setNewGuest] = useState({
    name: '',
    phone: '',
    email: '',
    group: 'Amigos',
    companionsCount: 0,
    tableId: '',
    status: 'pendente' as const,
    notes: ''
  });

  const handleAddGuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGuest.name) return;

    const qr = generateQRCodeValue();
    const guestRecord: Guest = {
      id: generateId('gst'),
      eventId: event.id,
      name: newGuest.name,
      phone: newGuest.phone || '+351 900 000 000',
      email: newGuest.email || 'convidado@email.com',
      group: newGuest.group,
      tableId: newGuest.tableId || null,
      companionsCount: Number(newGuest.companionsCount),
      status: newGuest.status,
      qrCode: qr,
      checkedIn: false,
      checkedInAt: null,
      checkedOut: false,
      checkedOutAt: null,
      notes: newGuest.notes
    };

    onUpdateGuests([...guests, guestRecord]);
    
    // Auto-create log of confirmation
    const messageText = `Olá ${guestRecord.name}! A tua presença no evento ${event.name} foi confirmada. Segue o teu QR Code de acesso único: ${guestRecord.qrCode}. Não partilhes com outras pessoas. Local: ${event.location}. Esperamos por ti!`;
    
    onAddWhatsAppLog({
      id: generateId('wl'),
      eventId: event.id,
      guestId: guestRecord.id,
      guestName: guestRecord.name,
      phone: guestRecord.phone,
      message: messageText,
      status: 'enviado',
      type: 'confirmacao',
      timestamp: new Date().toISOString()
    });

    triggerToast(`✓ Convidado ${guestRecord.name} adicionado com QR Code ${guestRecord.qrCode}!`);
    
    setNewGuest({
      name: '',
      phone: '',
      email: '',
      group: 'Amigos',
      companionsCount: 0,
      tableId: '',
      status: 'pendente',
      notes: ''
    });
  };

  const handleDeleteGuest = (id: string) => {
    if (window.confirm('Tens a certeza que desejas remover este convidado?')) {
      const updated = guests.filter(g => g.id !== id);
      onUpdateGuests(updated);
      triggerToast('Convidado removido da base de dados.');
    }
  };

  const handleToggleGuestStatus = (guestId: string, status: 'confirmado' | 'pendente' | 'recusado') => {
    const updated = guests.map(g => {
      if (g.id === guestId) {
        return { ...g, status };
      }
      return g;
    });
    onUpdateGuests(updated);
    triggerToast(`Estado do convidado alterado para: ${status}`);
  };

  // Table Form
  const [newTable, setNewTable] = useState({ name: '', capacity: 8 });
  const handleAddTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTable.name) return;

    const tRecord: Table = {
      id: generateId('tbl'),
      eventId: event.id,
      name: newTable.name,
      capacity: Number(newTable.capacity)
    };

    onUpdateTables([...tables, tRecord]);
    triggerToast(`✓ Mesa ${tRecord.name} criada com sucesso!`);
    setNewTable({ name: '', capacity: 8 });
  };

  const handleDeleteTable = (id: string) => {
    if (window.confirm('Eliminar esta mesa irá desalocar todos os convidados sentados nela. Continuar?')) {
      const updatedTables = tables.filter(t => t.id !== id);
      // Deselect tableId for guests on this table
      const updatedGuests = guests.map(g => {
        if (g.eventId === event.id && g.tableId === id) {
          return { ...g, tableId: null };
        }
        return g;
      });
      onUpdateTables(updatedTables);
      onUpdateGuests(updatedGuests);
      triggerToast('Mesa eliminada e convidados desalocados.');
    }
  };

  const handleAssignGuestToTable = (guestId: string, tableId: string | null) => {
    const updated = guests.map(g => {
      if (g.id === guestId) {
        return { ...g, tableId: tableId || null };
      }
      return g;
    });
    onUpdateGuests(updated);
    triggerToast('Mesa do convidado redefinida.');
  };

  // Table Editing State
  const [editingTableId, setEditingTableId] = useState<string | null>(null);
  const [editingTableName, setEditingTableName] = useState<string>('');
  const [editingTableCapacity, setEditingTableCapacity] = useState<number>(8);

  const handleSaveTableEdit = (tableId: string) => {
    if (!editingTableName.trim()) {
      triggerToast('⚠️ O nome da mesa não pode estar vazio.');
      return;
    }
    const updatedTables = tables.map(t => {
      if (t.id === tableId) {
        return { ...t, name: editingTableName, capacity: editingTableCapacity };
      }
      return t;
    });
    onUpdateTables(updatedTables);
    setEditingTableId(null);
    triggerToast('✓ Nome e capacidade da mesa atualizados!');
  };

  // WhatsApp Simulator State
  const [whatsappMockSelectedGuest, setWhatsappMockSelectedGuest] = useState(eventGuests[0]?.id || '');
  const [whatsappMockSelectedTemplate, setWhatsappMockSelectedTemplate] = useState('confirmacao');
  const [whatsappMockCustomMessage, setWhatsappMockCustomMessage] = useState('');

  const parseMessageVariables = (template: string, guest: Guest) => {
    const inviteLink = `${window.location.origin}?invite=${event.subdomain}`;
    const qrCodeLink = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(guest.qrCode)}`;
    const mapsLink = event.mapsUrl || `https://maps.google.com/?q=${encodeURIComponent(event.location)}`;
    return template
      .replace(/{NOME_CONVIDADO}/g, guest.name)
      .replace(/{CODIGO_QR}/g, guest.qrCode)
      .replace(/{LINK_CONVITE}/g, inviteLink)
      .replace(/{LINK_QR_CODE}/g, qrCodeLink)
      .replace(/{LOCALIZACAO}/g, event.location)
      .replace(/{HORARIO}/g, event.time)
      .replace(/{DRESS_CODE}/g, event.dressCode || 'Formal')
      .replace(/{LINK_MAPS}/g, mapsLink);
  };

  const handleTrigger7DayCampaign = () => {
    const eligibleGuests = eventGuests.filter(g => g.status === 'confirmado');
    if (eligibleGuests.length === 0) {
      triggerToast('⚠️ Nenhum convidado confirmado elegível para receber o lembrete.');
      return;
    }

    const template7Days = eventReminders.find(r => r.daysBefore === 7);
    const templateText = template7Days?.messageTemplate || 'Olá {NOME_CONVIDADO}! Falta apenas 1 semana (7 dias) para o nosso grande dia! 🌟 Para facilitar a tua entrada e agilizar a recepção, aqui tens o teu passe com QR Code: {LINK_QR_CODE}. Local do Evento: {LINK_MAPS}.';

    let count = 0;
    eligibleGuests.forEach(guest => {
      const parsedText = parseMessageVariables(templateText, guest);

      onAddWhatsAppLog({
        id: generateId('wl'),
        eventId: event.id,
        guestId: guest.id,
        guestName: guest.name,
        phone: guest.phone,
        message: parsedText,
        status: 'enviado',
        type: 'lembrete',
        timestamp: new Date().toISOString()
      });
      count++;
    });

    triggerToast(`🚀 Automação Ativa! Enviadas ${count} mensagens de 1 semana (7 dias) via WhatsApp automaticamente com imagem de QR Code e link de localização!`);
  };

  const handleSendSimulatedWhatsApp = () => {
    const targetGuest = eventGuests.find(g => g.id === whatsappMockSelectedGuest);
    if (!targetGuest) return;

    let textToSend = whatsappMockCustomMessage;
    if (!textToSend) {
      if (whatsappMockSelectedTemplate === 'confirmacao') {
        textToSend = `Olá ${targetGuest.name}. A tua presença foi confirmada. Segue o teu QR Code: ${targetGuest.qrCode}. Mostra este código na entrada. Não partilhes com outras pessoas.`;
      } else {
        const foundRem = eventReminders.find(r => r.daysBefore === Number(whatsappMockSelectedTemplate));
        textToSend = foundRem ? parseMessageVariables(foundRem.messageTemplate, targetGuest) : `Aviso importante para ${targetGuest.name}!`;
      }
    }

    onAddWhatsAppLog({
      id: generateId('wl'),
      eventId: event.id,
      guestId: targetGuest.id,
      guestName: targetGuest.name,
      phone: targetGuest.phone,
      message: textToSend,
      status: 'enviado',
      type: whatsappMockSelectedTemplate === 'confirmacao' ? 'confirmacao' : 'lembrete',
      timestamp: new Date().toISOString()
    });

    triggerToast(`✓ Mensagem enviada via WhatsApp para ${targetGuest.name}!`);
    setWhatsappMockCustomMessage('');
  };

  // Finance addition
  const [newExpense, setNewExpense] = useState({ description: '', value: '', category: 'Alimentação', status: 'pendente' as const });
  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpense.description || !newExpense.value) return;

    const record: FinancialRecord = {
      id: generateId('f'),
      description: newExpense.description,
      value: Number(newExpense.value),
      category: newExpense.category,
      status: newExpense.status
    };

    const updatedEvent = {
      ...event,
      finances: [...(event.finances || []), record]
    };

    onUpdateEvent(updatedEvent);
    triggerToast('✓ Despesa adicionada ao orçamento!');
    setNewExpense({ description: '', value: '', category: 'Alimentação', status: 'pendente' });
  };

  const handleDeleteExpense = (id: string) => {
    const updatedFinances = event.finances.filter(f => f.id !== id);
    onUpdateEvent({
      ...event,
      finances: updatedFinances
    });
    triggerToast('Despesa removida.');
  };

  const handleToggleExpenseStatus = (id: string) => {
    const updatedFinances = event.finances.map(f => {
      if (f.id === id) {
        return { ...f, status: f.status === 'pago' ? 'pendente' as const : 'pago' as const };
      }
      return f;
    });
    onUpdateEvent({
      ...event,
      finances: updatedFinances
    });
    triggerToast('Estado do pagamento alterado.');
  };

  // Gift item addition
  const [newGift, setNewGift] = useState({ name: '', price: '' });
  const handleAddGift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGift.name || !newGift.price) return;

    const newItem: PresentItem = {
      id: generateId('p'),
      name: newGift.name,
      price: Number(newGift.price),
      received: false
    };

    onUpdateEvent({
      ...event,
      presents: [...(event.presents || []), newItem]
    });

    triggerToast('✓ Item adicionado à lista de presentes!');
    setNewGift({ name: '', price: '' });
  };

  const handleDeleteGift = (id: string) => {
    const updated = event.presents.filter(p => p.id !== id);
    onUpdateEvent({
      ...event,
      presents: updated
    });
    triggerToast('Presente removido.');
  };

  return (
    <div className="flex flex-col min-h-screen bg-zinc-50 border border-zinc-200/50 rounded-2xl overflow-hidden shadow-sm animate-fade-in">
      {/* Top event branding header bar */}
      <div className="bg-zinc-900 text-white p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <img 
            src={event.logoUrl} 
            alt={event.name} 
            className="w-16 h-16 rounded-2xl object-cover border-2 border-zinc-700/80 ring-4 ring-rose-500/15 shadow-md"
          />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-sans font-bold tracking-tight">{event.name}</h2>
              <span className="text-[10px] font-mono tracking-wide uppercase px-1.5 py-0.5 bg-zinc-800 text-zinc-300 rounded border border-zinc-700">
                Host
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Subdomínio Ativo: <span className="text-zinc-300 font-mono font-medium">{event.subdomain}.empresa.com</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Connection Status Badge */}
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-bold font-mono border ${
            isOnline 
              ? 'bg-emerald-950/60 text-emerald-300 border-emerald-900/50' 
              : 'bg-amber-950/80 text-amber-300 border-amber-900/50 animate-pulse'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            {isOnline ? 'ONLINE' : 'OFFLINE'}
          </span>

          <button
            onClick={handleExportBackup}
            title="Descarregar backup de segurança local"
            className="px-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-750 border border-zinc-700 text-zinc-300 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            Backup
          </button>

          <label className="px-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-750 border border-zinc-700 text-zinc-300 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Restaurar
            <input 
              type="file" 
              accept=".json" 
              onChange={handleImportBackup} 
              className="hidden" 
            />
          </label>

          <button
            onClick={onBackToAdmin}
            className="px-3 py-1.5 text-xs font-semibold bg-zinc-800 hover:bg-zinc-750 text-zinc-200 rounded-lg transition-all cursor-pointer"
          >
            Sair do Painel
          </button>
        </div>
      </div>

      {/* Tabs navigation row */}
      <div className="bg-white border-b border-zinc-200 px-4 py-1 flex overflow-x-auto gap-2 no-scrollbar">
        {[
          { id: 'dashboard', label: 'Dashboard', icon: Users },
          { id: 'appearance', label: 'Aparência & Identidade', icon: Palette },
          { id: 'guests', label: 'Convidados', icon: UserCheck },
          { id: 'scan', label: 'Leitor QR Code (Check-in)', icon: QrCode },
          { id: 'tables', label: 'Mapa de Mesas', icon: Layers },
          { id: 'reminders', label: 'Lembretes & WhatsApp', icon: Smartphone },
          { id: 'gifts', label: 'Presentes & Galeria', icon: Heart },
          { id: 'finances', label: 'Orçamento', icon: DollarSign },
          { id: 'google_drive', label: 'Google Drive', icon: Cloud },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-3 py-3 text-xs font-medium border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                isActive 
                  ? 'border-zinc-900 text-zinc-900 font-semibold' 
                  : 'border-transparent text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Container Workspace */}
      <div className="flex-1 p-6 max-w-7xl w-full mx-auto">
        
        {/* Toast Notification inside view */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 bg-zinc-900 border border-zinc-800 text-white text-xs px-4 py-3 rounded-xl shadow-lg z-50 flex items-center gap-2 animate-scale-up">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* 1. DASHBOARD OVERVIEW */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-zinc-200 p-5 rounded-2xl shadow-sm">
                <span className="text-[10px] text-zinc-400 font-mono block uppercase tracking-wider">Total Convidados</span>
                <p className="text-2xl font-bold text-zinc-900 mt-1">{totalGuests}</p>
                <div className="flex gap-2 text-[10px] text-zinc-500 mt-1">
                  <span>{pendingCount} Pendentes</span>
                  <span>•</span>
                  <span>{declinedCount} Recusados</span>
                </div>
              </div>

              <div className="bg-white border border-zinc-200 p-5 rounded-2xl shadow-sm">
                <span className="text-[10px] text-zinc-400 font-mono block uppercase tracking-wider">Confirmados (+Acomp)</span>
                <p className="text-2xl font-bold text-emerald-600 mt-1">
                  {totalExpectedPeopleCount} <span className="text-xs text-zinc-500 font-normal">({totalConfirmedCount} convites)</span>
                </p>
                <span className="text-[10px] text-zinc-500 mt-1 block">Acompanhantes: {totalCompanionsCount}</span>
              </div>

              <div className="bg-white border border-zinc-200 p-5 rounded-2xl shadow-sm">
                <span className="text-[10px] text-zinc-400 font-mono block uppercase tracking-wider">Check-ins efetuados</span>
                <p className="text-2xl font-bold text-zinc-900 mt-1">
                  {totalPresentCount} <span className="text-xs text-zinc-500 font-normal">({totalCheckedIn} convites)</span>
                </p>
                <span className="text-[10px] text-emerald-500 mt-1 block font-semibold">
                  {totalExpectedPeopleCount > 0 ? Math.round((totalPresentCount / totalExpectedPeopleCount) * 100) : 0}% Presentes no Local
                </span>
              </div>

              <div className="bg-white border border-zinc-200 p-5 rounded-2xl shadow-sm">
                <span className="text-[10px] text-zinc-400 font-mono block uppercase tracking-wider">Ainda por chegar</span>
                <p className="text-2xl font-bold text-amber-600 mt-1">{totalAbsentCount}</p>
                <span className="text-[10px] text-zinc-500 mt-1 block">Presenças restantes estimadas</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Seating distribution summary */}
              <div className="bg-white border border-zinc-200 p-6 rounded-2xl shadow-sm space-y-4 lg:col-span-2">
                <h3 className="text-sm font-semibold text-zinc-900 font-sans">Ocupação por Mesa</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {eventTables.map(table => {
                    const tableGuests = eventGuests.filter(g => g.tableId === table.id && g.status === 'confirmado');
                    const seatedCount = tableGuests.reduce((acc, g) => acc + 1 + g.companionsCount, 0);
                    const fillPercentage = Math.round((seatedCount / table.capacity) * 100);

                    return (
                      <div key={table.id} className="border border-zinc-100 p-3 rounded-xl bg-zinc-50/50">
                        <div className="flex justify-between text-xs font-semibold text-zinc-800">
                          <span>{table.name}</span>
                          <span>{seatedCount}/{table.capacity} lugares</span>
                        </div>
                        <div className="w-full bg-zinc-200 h-1.5 rounded-full mt-2 overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${fillPercentage > 100 ? 'bg-red-500' : 'bg-zinc-900'}`}
                            style={{ width: `${Math.min(fillPercentage, 100)}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-zinc-400 mt-1.5 block font-mono">
                          {fillPercentage}% preenchida
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Real-time check-in gate stream */}
              <div className="bg-white border border-zinc-200 p-6 rounded-2xl shadow-sm flex flex-col justify-between">
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-zinc-900 font-sans">Histórico de Entradas Ativas</h3>
                  <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                    {eventGuests.filter(g => g.checkedIn).length === 0 ? (
                      <p className="text-xs text-zinc-500 text-center py-6">Nenhum check-in efetuado ainda.</p>
                    ) : (
                      eventGuests
                        .filter(g => g.checkedIn)
                        .sort((a,b) => new Date(b.checkedInAt || '').getTime() - new Date(a.checkedInAt || '').getTime())
                        .map(g => (
                          <div key={g.id} className="flex gap-2.5 items-start text-xs border-b border-zinc-100 pb-2">
                            <span className="p-1 bg-emerald-50 text-emerald-600 rounded-full mt-0.5">
                              <Check className="w-3 h-3" />
                            </span>
                            <div>
                              <p className="font-semibold text-zinc-800">{g.name}</p>
                              <p className="text-[10px] text-zinc-500">
                                {g.companionsCount > 0 ? `+ ${g.companionsCount} acompanhantes` : 'Individual'}
                              </p>
                              <span className="text-[9px] text-zinc-400 font-mono">
                                Entrou às {new Date(g.checkedInAt || '').toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-zinc-100 mt-4 text-center">
                  <button
                    onClick={() => setActiveTab('guests')}
                    className="text-xs font-semibold text-zinc-900 hover:underline flex items-center justify-center gap-1 mx-auto cursor-pointer"
                  >
                    Ver lista completa <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. APPEARANCE & BRANDING */}
        {activeTab === 'appearance' && (
          <form onSubmit={handleSaveAppearance} className="space-y-6">
            
            {/* LINK EXCLUSIVO CARD */}
            <div className="bg-gradient-to-r from-emerald-50 to-emerald-100/50 border border-emerald-200 rounded-2xl p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-emerald-500 rounded-xl text-white">
                  <Layers className="w-5 h-5" />
                </div>
                <div className="space-y-3 flex-1">
                  <div>
                    <h4 className="text-sm font-bold text-emerald-950 flex items-center gap-1.5">
                      Links Exclusivos de Acesso (Isolamento de Cliente)
                    </h4>
                    <p className="text-xs text-emerald-800 mt-1">
                      Envie estes links para o seu cliente final ou convidados. Eles acederão **unicamente** ao evento deles, sem ver outros eventos do sistema ou o simulador global!
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    {/* Link do Site Público (Convidados) */}
                    <div className="bg-white border border-emerald-200 rounded-xl p-4 shadow-sm relative overflow-hidden group">
                      <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
                      <div className="text-[10px] uppercase font-mono tracking-wider text-zinc-400 font-semibold mb-1">
                        Link de Convite (Para os Convidados)
                      </div>
                      <div className="font-semibold text-xs text-zinc-900 mb-2 truncate">
                        {window.location.origin}/?invite={appearanceForm.subdomain}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(`${window.location.origin}/?invite=${appearanceForm.subdomain}`);
                          triggerToast('✓ Link de convite público copiado!');
                        }}
                        className="w-full py-1.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800 font-bold text-[11px] rounded-lg transition-colors cursor-pointer text-center"
                      >
                        Copiar Link do Convite
                      </button>
                    </div>

                    {/* Link do Painel do Anfitrião (Cliente) */}
                    <div className="bg-white border border-emerald-200 rounded-xl p-4 shadow-sm relative overflow-hidden group">
                      <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500" />
                      <div className="text-[10px] uppercase font-mono tracking-wider text-zinc-400 font-semibold mb-1">
                        Link do Painel do Cliente (Anfitrião)
                      </div>
                      <div className="font-semibold text-xs text-zinc-900 mb-2 truncate">
                        {window.location.origin}/?client={appearanceForm.subdomain}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(`${window.location.origin}/?client=${appearanceForm.subdomain}`);
                          triggerToast('✓ Link do painel do cliente copiado!');
                        }}
                        className="w-full py-1.5 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-800 font-bold text-[11px] rounded-lg transition-colors cursor-pointer text-center"
                      >
                        Copiar Link do Painel
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="p-6 border-b border-zinc-100">
                <h3 className="text-sm font-semibold text-zinc-900">Personalizar Identidade Visual & Perfil do Evento</h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Altere capa, logo, história, dress code, trilha musical e design. Os convidados verão estas alterações no site público instantaneamente.
                </p>
              </div>

              <div className="p-6 space-y-6">
                
                {/* BRANDING IMAGES PRESETS SECTION */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-zinc-100">
                  
                  {/* LOGO / PROFILE PHOTO UPLOAD */}
                  <div className="space-y-3">
                    <label className="text-xs font-bold text-zinc-700 block">Foto de Perfil / Logo do Evento</label>
                    
                    <div className="flex items-center gap-4">
                      <img 
                        src={appearanceForm.logoUrl || 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=150&h=150&fit=crop&q=80'} 
                        alt="Preview Logo" 
                        className="w-16 h-16 rounded-full border border-zinc-200 object-cover shadow-sm bg-zinc-50 shrink-0"
                      />
                      <div className="flex-1 space-y-2">
                        <input 
                          type="text" 
                          value={appearanceForm.logoUrl}
                          onChange={e => setAppearanceForm({...appearanceForm, logoUrl: e.target.value})}
                          placeholder="URL ou base64 da foto de perfil..."
                          className="w-full px-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
                        />
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-1 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors shadow-xs">
                            <Upload className="w-3.5 h-3.5" />
                            Escolher foto da galeria
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden" 
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  compressImage(file, 800, 800, 0.75)
                                    .then(compressedUrl => {
                                      setAppearanceForm({...appearanceForm, logoUrl: compressedUrl});
                                      triggerToast('✓ Foto de perfil carregada com sucesso!');
                                    })
                                    .catch(err => {
                                      console.error("Error compressing logo:", err);
                                      triggerToast('Erro ao processar imagem.');
                                    });
                                }
                              }}
                            />
                          </label>
                          {appearanceForm.logoUrl && (
                            <button
                              type="button"
                              onClick={() => setAppearanceForm({...appearanceForm, logoUrl: ''})}
                              className="text-[10px] text-rose-600 hover:underline cursor-pointer"
                            >
                              Remover
                            </button>
                          )}
                        </div>
                        <span className="text-[10px] text-zinc-400 block">Selecione um arquivo do dispositivo ou use os presets de teste abaixo:</span>
                      </div>
                    </div>

                    {/* Presets Grid */}
                    <div className="grid grid-cols-4 gap-2 pt-1">
                      {[
                        { name: 'Casamento', url: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=150&h=150&fit=crop&q=80' },
                        { name: '15 Anos', url: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=150&h=150&fit=crop&q=80' },
                        { name: 'Tech', url: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=150&h=150&fit=crop&q=80' },
                        { name: 'Party', url: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=150&h=150&fit=crop&q=80' }
                      ].map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => setAppearanceForm({...appearanceForm, logoUrl: preset.url})}
                          className={`border rounded-lg p-1 text-center hover:border-zinc-500 transition-colors cursor-pointer bg-zinc-50/50 ${
                            appearanceForm.logoUrl === preset.url ? 'border-zinc-950 bg-zinc-100 ring-1 ring-zinc-950' : 'border-zinc-200'
                          }`}
                        >
                          <img src={preset.url} alt={preset.name} className="w-full h-8 object-cover rounded mb-0.5" />
                          <span className="text-[8px] font-medium text-zinc-600 block truncate">{preset.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* COVER IMAGE UPLOAD */}
                  <div className="space-y-3">
                    <label className="text-xs font-bold text-zinc-700 block">Imagem de Capa do Evento</label>
                    
                    <div className="space-y-2">
                      <div className="h-16 w-full rounded-lg border border-zinc-200 overflow-hidden shadow-sm relative">
                        <img 
                          src={appearanceForm.coverUrl || 'https://images.unsplash.com/photo-1519741497674-611481863552?w=1200&h=600&fit=crop&q=80'} 
                          alt="Preview Cover" 
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/10 flex items-center justify-center">
                          <span className="text-[9px] font-semibold text-white bg-black/60 px-2 py-0.5 rounded backdrop-blur-xs">Pré-visualização da Capa</span>
                        </div>
                      </div>
                      <div className="flex-1 space-y-2">
                        <input 
                          type="text" 
                          value={appearanceForm.coverUrl}
                          onChange={e => setAppearanceForm({...appearanceForm, coverUrl: e.target.value})}
                          placeholder="URL ou base64 da imagem de capa..."
                          className="w-full px-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
                        />
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-1 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors shadow-xs">
                            <Upload className="w-3.5 h-3.5" />
                            Escolher capa da galeria
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden" 
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  compressImage(file, 1200, 600, 0.75)
                                    .then(compressedUrl => {
                                      setAppearanceForm({...appearanceForm, coverUrl: compressedUrl});
                                      triggerToast('✓ Capa do evento carregada com sucesso!');
                                    })
                                    .catch(err => {
                                      console.error("Error compressing cover:", err);
                                      triggerToast('Erro ao processar imagem.');
                                    });
                                }
                              }}
                            />
                          </label>
                          {appearanceForm.coverUrl && (
                            <button
                              type="button"
                              onClick={() => setAppearanceForm({...appearanceForm, coverUrl: ''})}
                              className="text-[10px] text-rose-600 hover:underline cursor-pointer"
                            >
                              Remover
                            </button>
                          )}
                        </div>
                        <span className="text-[10px] text-zinc-400 block">Selecione um arquivo do dispositivo ou use os presets de teste abaixo:</span>
                      </div>
                    </div>

                    {/* Presets Grid */}
                    <div className="grid grid-cols-4 gap-2 pt-1">
                      {[
                        { name: 'Casamento', url: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=1200&h=600&fit=crop&q=80' },
                        { name: 'Neon Party', url: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=1200&h=600&fit=crop&q=80' },
                        { name: 'Tech Conf', url: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&h=600&fit=crop&q=80' },
                        { name: 'Gala Dinner', url: 'https://images.unsplash.com/photo-1519225495810-7512c696505a?w=1200&h=600&fit=crop&q=80' }
                      ].map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => setAppearanceForm({...appearanceForm, coverUrl: preset.url})}
                          className={`border rounded-lg p-1 text-center hover:border-zinc-500 transition-colors cursor-pointer bg-zinc-50/50 ${
                            appearanceForm.coverUrl === preset.url ? 'border-zinc-950 bg-zinc-100 ring-1 ring-zinc-950' : 'border-zinc-200'
                          }`}
                        >
                          <img src={preset.url} alt={preset.name} className="w-full h-8 object-cover rounded mb-0.5" />
                          <span className="text-[8px] font-medium text-zinc-600 block truncate">{preset.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-zinc-700">Nome do Evento</label>
                      <input 
                        type="text" 
                        required
                        value={appearanceForm.name} 
                        onChange={e => setAppearanceForm({...appearanceForm, name: e.target.value})}
                        className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-zinc-700">Subdomínio Personalizado (Identificador Único)</label>
                      <div className="flex items-center">
                        <span className="px-2.5 py-2 bg-zinc-100 border border-r-0 border-zinc-200 rounded-l-lg text-[10px] font-mono text-zinc-500 shrink-0">
                          eventos.com/
                        </span>
                        <input 
                          type="text" 
                          required
                          value={appearanceForm.subdomain} 
                          onChange={e => setAppearanceForm({...appearanceForm, subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')})}
                          placeholder="ex: joao-e-ana"
                          className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-r-lg focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950 font-mono"
                        />
                      </div>
                      <span className="text-[9px] text-zinc-400 block mt-1">
                        Apenas letras minúsculas, números e hífens. Isto alterará as URLs exclusivas do cliente de forma imediata!
                      </span>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-zinc-700">História Principal (Apresentação)</label>
                      <textarea 
                        rows={4}
                        value={appearanceForm.story} 
                        onChange={e => setAppearanceForm({...appearanceForm, story: e.target.value})}
                        className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-zinc-950 focus:border-zinc-950"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-zinc-700">Data</label>
                        <input 
                          type="date" 
                          required
                          value={appearanceForm.date} 
                          onChange={e => setAppearanceForm({...appearanceForm, date: e.target.value})}
                          className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-zinc-700">Hora</label>
                        <input 
                          type="time" 
                          required
                          value={appearanceForm.time} 
                          onChange={e => setAppearanceForm({...appearanceForm, time: e.target.value})}
                          className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-zinc-700">Localização por Extenso</label>
                      <input 
                        type="text" 
                        required
                        value={appearanceForm.location} 
                        onChange={e => setAppearanceForm({...appearanceForm, location: e.target.value})}
                        className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-zinc-700">Link do Google Maps</label>
                      <input 
                        type="text" 
                        value={appearanceForm.mapsUrl} 
                        onChange={e => setAppearanceForm({...appearanceForm, mapsUrl: e.target.value})}
                        placeholder="Ex: https://maps.google.com/?q=Quinta+da+Lapinha+Sintra"
                        className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-zinc-700">Dress Code</label>
                      <input 
                        type="text" 
                        value={appearanceForm.dressCode} 
                        onChange={e => setAppearanceForm({...appearanceForm, dressCode: e.target.value})}
                        placeholder="Ex: Gala Formal (Evitar branco e tons claros)"
                        className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-zinc-700">Cor do Tema (Principal)</label>
                        <div className="flex gap-2">
                          <input 
                            type="color" 
                            value={appearanceForm.themeColor} 
                            onChange={e => setAppearanceForm({...appearanceForm, themeColor: e.target.value})}
                            className="w-10 h-8 p-0.5 border border-zinc-200 rounded cursor-pointer"
                          />
                          <span className="text-xs font-mono text-zinc-500 self-center">{appearanceForm.themeColor}</span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-zinc-700">Tipografia (Fonte)</label>
                        <select 
                          value={appearanceForm.fontFamily} 
                          onChange={e => setAppearanceForm({...appearanceForm, fontFamily: e.target.value as any})}
                          className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                        >
                          <option value="font-sans">Inter (Moderno/Corporativo)</option>
                          <option value="font-serif">Playfair (Clássico/Romântico)</option>
                          <option value="font-mono">JetBrains Mono (Tech/Minimalista)</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-zinc-700">Link Trilha Sonora (Música de Fundo)</label>
                      <input 
                        type="text" 
                        value={appearanceForm.musicUrl} 
                        onChange={e => setAppearanceForm({...appearanceForm, musicUrl: e.target.value})}
                        placeholder="Link MP3 direto para tocar no site público"
                        className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-zinc-100 pt-5 flex justify-end gap-3">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer"
                  >
                    Guardar Todas as Alterações
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* 3. GUESTS MANAGEMENT */}
        {activeTab === 'guests' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* List and search (left 2 cols) */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm p-4 flex flex-col sm:flex-row gap-3 justify-between items-center">
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    placeholder="Filtrar por nome ou e-mail..."
                    value={guestSearch}
                    onChange={e => setGuestSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                  />
                </div>

                <div className="flex gap-2 w-full sm:w-auto">
                  <select
                    value={guestGroupFilter}
                    onChange={e => setGuestGroupFilter(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none cursor-pointer"
                  >
                    <option value="todos">Todos os Grupos</option>
                    {groupsList.map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>

                  <select
                    value={guestStatusFilter}
                    onChange={e => setGuestStatusFilter(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none cursor-pointer"
                  >
                    <option value="todos">Todos os Estados</option>
                    <option value="confirmado">Confirmados</option>
                    <option value="pendente">Pendentes</option>
                    <option value="recusado">Recusados</option>
                    <option value="checkedIn">Check-in Efetuado</option>
                  </select>
                </div>
              </div>

              {/* Table of Guests */}
              <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-zinc-50 border-b border-zinc-100 text-[10px] font-mono uppercase text-zinc-400">
                        <th className="p-3.5 font-medium pl-5">Convidado</th>
                        <th className="p-3.5 font-medium">Contacto / Grupo</th>
                        <th className="p-3.5 font-medium text-center">Acomp.</th>
                        <th className="p-3.5 font-medium text-center">Estado</th>
                        <th className="p-3.5 font-medium text-center">QR Code</th>
                        <th className="p-3.5 font-medium text-right pr-5">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 text-xs text-zinc-700">
                      {filteredGuests.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-zinc-400">
                            Nenhum convidado registado correspondente aos filtros.
                          </td>
                        </tr>
                      ) : (
                        filteredGuests.map((gst) => (
                          <tr key={gst.id} className="hover:bg-zinc-50/60 transition-colors">
                            <td className="p-3.5 pl-5">
                              <div className="font-semibold text-zinc-950 flex items-center gap-1.5">
                                {gst.name}
                                {gst.checkedIn && (
                                  <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded text-[9px] font-mono uppercase">
                                    No Local
                                  </span>
                                )}
                              </div>
                              {gst.email && <span className="text-[10px] text-zinc-400 block mt-0.5">{gst.email}</span>}
                              {gst.notes && <p className="text-[9px] text-zinc-400 max-w-xs mt-1 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded truncate" title={gst.notes}>Obs: {gst.notes}</p>}
                            </td>
                            <td className="p-3.5">
                              <span className="block">{gst.phone}</span>
                              <span className="inline-block mt-0.5 px-1.5 py-0.5 bg-zinc-100 text-zinc-600 rounded text-[9px] font-medium font-mono">
                                {gst.group || 'Geral'}
                              </span>
                            </td>
                            <td className="p-3.5 text-center font-mono font-medium">
                              +{gst.companionsCount}
                            </td>
                            <td className="p-3.5 text-center">
                              <div className="flex justify-center">
                                <select
                                  value={gst.status}
                                  onChange={e => handleToggleGuestStatus(gst.id, e.target.value as any)}
                                  className={`px-2 py-0.5 text-[10px] rounded-full border focus:outline-none cursor-pointer font-medium ${
                                    gst.status === 'confirmado' 
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                                      : gst.status === 'recusado'
                                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                                      : 'bg-zinc-100 text-zinc-600 border-zinc-200'
                                  }`}
                                >
                                  <option value="confirmado">Confirmado</option>
                                  <option value="pendente">Pendente</option>
                                  <option value="recusado">Recusado</option>
                                </select>
                              </div>
                            </td>
                            <td className="p-3.5 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <span className="px-1.5 py-0.5 bg-zinc-50 text-zinc-500 rounded font-mono border border-zinc-100 text-[10px]">
                                  {gst.qrCode}
                                </span>
                                <button
                                  onClick={() => setSelectedLightboxItem({
                                    id: gst.id,
                                    url: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(gst.qrCode)}`,
                                    type: 'image',
                                    caption: `Passe de Entrada Individual (QR Code) de ${gst.name}`,
                                    author: gst.name,
                                    createdAt: new Date().toISOString()
                                  })}
                                  className="p-1 hover:bg-zinc-100 text-zinc-400 hover:text-zinc-800 rounded transition-colors cursor-pointer"
                                  title="Ver e Descarregar Imagem do QR Code"
                                >
                                  <QrCode className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                            <td className="p-3.5 text-right pr-5 space-x-1.5">
                              <button
                                onClick={() => handleDeleteGuest(gst.id)}
                                className="p-1.5 hover:bg-zinc-100 hover:text-rose-600 rounded-lg text-zinc-400 transition-colors cursor-pointer inline-block"
                                title="Remover Convidado"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Addition form (right 1 col) */}
            <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm p-5 h-fit space-y-4">
              <div className="border-b border-zinc-100 pb-3 flex items-center gap-2 text-zinc-950 font-semibold">
                <UserPlus className="w-4 h-4 text-zinc-600" />
                <h3 className="text-sm">Adicionar Novo Convidado</h3>
              </div>

              <form onSubmit={handleAddGuest} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-600">Nome</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Maria Alice"
                    value={newGuest.name}
                    onChange={e => setNewGuest({...newGuest, name: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-600">Telemóvel</label>
                    <input
                      type="text"
                      placeholder="+351 900..."
                      value={newGuest.phone}
                      onChange={e => setNewGuest({...newGuest, phone: e.target.value})}
                      className="w-full px-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-600">Grupo</label>
                    <input
                      type="text"
                      placeholder="Ex: Noiva, VIP"
                      value={newGuest.group}
                      onChange={e => setNewGuest({...newGuest, group: e.target.value})}
                      className="w-full px-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-600">E-mail</label>
                  <input
                    type="email"
                    placeholder="maria@email.com"
                    value={newGuest.email}
                    onChange={e => setNewGuest({...newGuest, email: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-600">Acompanhantes</label>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      value={newGuest.companionsCount}
                      onChange={e => setNewGuest({...newGuest, companionsCount: Number(e.target.value)})}
                      className="w-full px-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-600">Mesa</label>
                    <select
                      value={newGuest.tableId}
                      onChange={e => setNewGuest({...newGuest, tableId: e.target.value})}
                      className="w-full px-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg cursor-pointer"
                    >
                      <option value="">Sem mesa (Solto)</option>
                      {eventTables.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-600">Notas Especiais</label>
                  <textarea
                    rows={2}
                    placeholder="Restrições alimentares, alergias..."
                    value={newGuest.notes}
                    onChange={e => setNewGuest({...newGuest, notes: e.target.value})}
                    className="w-full px-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full mt-2 py-2 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs rounded-lg shadow-sm cursor-pointer transition-all"
                >
                  Confirmar e Gerar QR Code
                </button>
              </form>
            </div>
          </div>
        )}

        {/* 3.1 QR CODE SCANNER & CHECK-IN CONTROLE DE PORTARIA */}
        {activeTab === 'scan' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center bg-white p-5 border border-zinc-200 rounded-2xl shadow-sm">
              <div>
                <h3 className="text-base font-bold text-zinc-950 flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-zinc-900" />
                  Controlo de Portaria & Leitor de QR Code
                </h3>
                <p className="text-xs text-zinc-500 mt-1">
                  Valide os convites no local do evento. O sistema impede segundas entradas (duplicações) e permite travar o leitor após a identificação para evitar que a câmara se mexa.
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-100 text-xs font-semibold rounded-lg font-mono">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  {totalCheckedIn} Presentes
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-50 text-zinc-600 border border-zinc-200 text-xs font-semibold rounded-lg font-mono">
                  {totalAbsentCount} Em Falta
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Leitor/Viewfinder (5 cols) */}
              <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex justify-between items-center border-b border-zinc-100 pb-3">
                  <span className="text-xs font-bold text-zinc-800 uppercase tracking-wider font-mono">Leitor / Câmara Ativa</span>
                  {cameraActive && (
                    <button
                      onClick={() => setCameraLocked(!cameraLocked)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                        cameraLocked 
                          ? 'bg-amber-100 text-amber-700 hover:bg-amber-150' 
                          : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                      }`}
                    >
                      {cameraLocked ? (
                        <>
                          <Lock className="w-3 h-3" />
                          Leitor Travado
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3 h-3" />
                          Travar Câmara
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="relative bg-zinc-950 aspect-[4/3] rounded-xl overflow-hidden border border-zinc-800 flex flex-col items-center justify-center text-center shadow-inner group">
                  {cameraActive ? (
                    <>
                      {/* Real Video Stream */}
                      <video
                        ref={videoRef}
                        playsInline
                        muted
                        className={`w-full h-full object-cover transition-opacity duration-300 ${
                          cameraLocked ? 'opacity-40 filter grayscale' : 'opacity-100'
                        }`}
                      />

                      {/* Moving laser scanner line */}
                      {!cameraLocked && (
                        <div className="absolute left-0 right-0 h-0.5 bg-emerald-500 shadow-[0_0_12px_#10b981] animate-bounce" style={{ top: '10%', animationDuration: '3s' }} />
                      )}

                      {/* Target square overlay */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className={`w-48 h-48 border-2 rounded-2xl transition-colors duration-300 ${
                          cameraLocked ? 'border-amber-500/40' : 'border-emerald-500/80 animate-pulse'
                        } flex items-center justify-center`}>
                          <div className="w-4 h-4 border-t-2 border-l-2 absolute top-0 left-0 border-current" style={{ margin: '-2px' }} />
                          <div className="w-4 h-4 border-t-2 border-r-2 absolute top-0 right-0 border-current" style={{ margin: '-2px' }} />
                          <div className="w-4 h-4 border-b-2 border-l-2 absolute bottom-0 left-0 border-current" style={{ margin: '-2px' }} />
                          <div className="w-4 h-4 border-b-2 border-r-2 absolute bottom-0 right-0 border-current" style={{ margin: '-2px' }} />
                        </div>
                      </div>

                      {/* Locked Screen Overlay */}
                      {cameraLocked && (
                        <div className="absolute inset-0 bg-black/65 backdrop-blur-[2px] flex flex-col items-center justify-center text-white p-4">
                          <Lock className="w-10 h-10 text-amber-500 mb-2 animate-bounce" />
                          <span className="text-xs font-bold font-mono tracking-wider text-amber-400 uppercase">Leitor Congelado</span>
                          <p className="text-[10px] text-zinc-300 mt-1 max-w-[200px]">
                            A câmara foi travada para evitar que mude de posição ou re-leia sem querer.
                          </p>
                          <button
                            onClick={() => {
                              setCameraLocked(false);
                              setScanResult({ status: 'idle' });
                            }}
                            className="mt-3.5 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-750 border border-zinc-700 text-[11px] font-bold rounded-lg cursor-pointer transition-all flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Recomeçar Leitura
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="p-6 space-y-3">
                      <div className="p-3 bg-zinc-900 rounded-full w-fit mx-auto text-zinc-600">
                        <Camera className="w-6 h-6" />
                      </div>
                      <p className="text-xs font-semibold text-zinc-300">Câmara do Dispositivo Desativa</p>
                      <p className="text-[10px] text-zinc-500 max-w-[220px] mx-auto leading-relaxed">
                        Ative a câmara traseira para efetuar leituras em tempo real através dos QR Codes dos convidados.
                      </p>
                      <button
                        onClick={startCamera}
                        className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-bold text-xs rounded-xl shadow transition-all cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Ativar Câmara de Portaria
                      </button>
                    </div>
                  )}
                </div>

                {cameraActive && (
                  <button
                    onClick={stopCamera}
                    className="w-full py-2 border border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 rounded-xl text-xs font-bold transition-all cursor-pointer text-center block"
                  >
                    Desligar Câmara
                  </button>
                )}
              </div>

              {/* Resultados & Painel de Simulação (7 cols) */}
              <div className="lg:col-span-7 space-y-6">
                
                {/* Result screen */}
                <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-sm space-y-4 min-h-[220px] flex flex-col justify-between">
                  <div className="border-b border-zinc-100 pb-3">
                    <span className="text-xs font-bold text-zinc-800 uppercase tracking-wider font-mono">Resultado da Leitura</span>
                  </div>

                  {scanResult.status === 'idle' && (
                    <div className="text-center py-8 text-zinc-400 space-y-2 flex-1 flex flex-col justify-center">
                      <QrCode className="w-8 h-8 mx-auto text-zinc-300 animate-pulse" />
                      <p className="text-xs font-medium">A aguardar leitura de QR Code...</p>
                      <p className="text-[10px] text-zinc-400">Aponte a câmara para o código ou use a simulação abaixo para testar.</p>
                    </div>
                  )}

                  {scanResult.status === 'not_found' && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 text-center space-y-3 flex-1 flex flex-col justify-center animate-scale-up">
                      <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto animate-pulse" />
                      <div>
                        <h4 className="text-xs font-extrabold text-amber-900 uppercase tracking-wider">Aviso: Convite Não Encontrado</h4>
                        <p className="text-[11px] text-amber-700 mt-1 max-w-md mx-auto leading-relaxed">
                          {scanResult.errorMsg}
                        </p>
                      </div>
                      <div className="pt-2">
                        <button
                          onClick={() => {
                            setCameraLocked(false);
                            setScanResult({ status: 'idle' });
                          }}
                          className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg shadow-sm transition-all cursor-pointer"
                        >
                          Tentar Novamente
                        </button>
                      </div>
                    </div>
                  )}

                  {scanResult.status === 'blocked' && (
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-5 text-center space-y-3 flex-1 flex flex-col justify-center animate-scale-up">
                      <ShieldAlert className="w-12 h-12 text-rose-600 mx-auto animate-bounce" />
                      <div>
                        <span className="px-2 py-0.5 bg-rose-100 text-rose-700 rounded text-[9px] font-mono uppercase tracking-wider font-bold">
                          Segunda Entrada Bloqueada!
                        </span>
                        <h4 className="text-sm font-extrabold text-rose-900 uppercase tracking-wider mt-1.5">
                          Acesso Recusado (Duplicado)
                        </h4>
                        <p className="text-[11px] text-rose-700 mt-2 max-w-md mx-auto leading-relaxed">
                          Este QR Code pertencente a <strong>{scanResult.guestName}</strong> já foi validado anteriormente na entrada e não pode ser reutilizado.
                        </p>
                        <div className="mt-4 bg-white/70 rounded-lg p-3 inline-block border border-rose-100 text-left space-y-1 text-[11px] text-rose-900">
                          <p><strong>Convidado:</strong> {scanResult.guestName}</p>
                          <p><strong>Mesa:</strong> {scanResult.table}</p>
                          <p><strong>Acompanhantes autorizados:</strong> +{scanResult.companions}</p>
                          <p><strong>Primeiro Check-in em:</strong> {new Date(scanResult.checkedInAt || '').toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</p>
                        </div>
                      </div>
                      <div className="pt-2">
                        <button
                          onClick={() => {
                            setCameraLocked(false);
                            setScanResult({ status: 'idle' });
                          }}
                          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer"
                        >
                          Libertar Câmara / Próximo Convidado
                        </button>
                      </div>
                    </div>
                  )}

                  {scanResult.status === 'success' && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 text-center space-y-3 flex-1 flex flex-col justify-center animate-scale-up">
                      <CheckCircle className="w-12 h-12 text-emerald-600 mx-auto animate-pulse" />
                      <div>
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[9px] font-mono uppercase tracking-wider font-bold">
                          Entrada Liberada
                        </span>
                        <h4 className="text-sm font-extrabold text-emerald-950 mt-1.5">
                          ✓ {scanResult.guestName}
                        </h4>
                        <p className="text-[11px] text-emerald-700 mt-1.5 leading-relaxed">
                          Check-in efetuado com sucesso para este convidado e os seus acompanhantes.
                        </p>
                        <div className="mt-4 bg-white/70 rounded-lg p-3 inline-block border border-emerald-100 text-left space-y-1 text-[11px] text-emerald-950 font-mono">
                          <p><strong>Mesa Reservada:</strong> {scanResult.table}</p>
                          <p><strong>Acompanhantes:</strong> +{scanResult.companions} pessoas</p>
                          <p><strong>Hora de Entrada:</strong> {new Date(scanResult.checkedInAt || '').toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}</p>
                        </div>
                      </div>
                      <div className="pt-2">
                        <button
                          onClick={() => {
                            setCameraLocked(false);
                            setScanResult({ status: 'idle' });
                          }}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer"
                        >
                          Libertar Câmara / Próximo Convidado
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Simulador de Scan Tool */}
                <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-sm space-y-4">
                  <div className="border-b border-zinc-100 pb-3">
                    <h4 className="text-xs font-bold text-zinc-800 uppercase tracking-wider font-mono">Simulador Prático de Leituras (Teste Rápido)</h4>
                    <p className="text-[10px] text-zinc-500 mt-0.5">Use este painel para testar os fluxos de sucesso e de bloqueio de segundas entradas de forma instantânea sem precisar de câmara física.</p>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      
                      {/* Manual typing */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider block">Inserir Código Manualmente</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Ex: 8F4KD82J93K"
                            value={qrScanInput}
                            onChange={e => setQrScanInput(e.target.value)}
                            className="flex-1 px-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg font-mono focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              handleProcessQRCode(qrScanInput);
                              setQrScanInput('');
                            }}
                            className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold rounded-lg transition-all cursor-pointer"
                          >
                            Simular Scan
                          </button>
                        </div>
                      </div>

                      {/* Dropdown fast selection */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider block">Escolha de Convidado para Testar</label>
                        <select
                          onChange={e => {
                            if (e.target.value) {
                              handleProcessQRCode(e.target.value);
                              e.target.value = '';
                            }
                          }}
                          className="w-full px-2.5 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg cursor-pointer"
                        >
                          <option value="">-- Selecione para simular o Scan --</option>
                          {eventGuests.map(g => (
                            <option key={g.id} value={g.qrCode}>
                              {g.name} ({g.qrCode}) - {g.checkedIn ? 'JÁ ENTROU' : 'Pendente'}
                            </option>
                          ))}
                        </select>
                      </div>

                    </div>

                    <div className="bg-zinc-50 border border-zinc-150 p-3 rounded-xl text-[11px] text-zinc-600 space-y-1.5">
                      <p className="font-semibold text-zinc-700">Instruções para Testar o Bloqueio de 2ª Entrada:</p>
                      <ul className="list-disc list-inside space-y-1 text-[10px]">
                        <li>Escolha um convidado que <strong>não tenha entrado</strong> para simular o check-in inicial (Ficará verde).</li>
                        <li>Selecione o <strong>mesmo convidado uma segunda vez</strong> para ver o bloqueio inteligente em ação (Ficará vermelho com alerta de bloqueio!).</li>
                      </ul>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          </div>
        )}

        {/* 4. SEATING PLAN (MAPA DE MESAS) */}
        {activeTab === 'tables' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
              <div>
                <h3 className="text-sm font-semibold text-zinc-950">Planeamento & Distribuição de Mesas</h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Arraste os convidados ou aloque-os nas mesas disponíveis e verifique a ocupação máxima.
                </p>
              </div>

              {/* Add table inline form */}
              <form onSubmit={handleAddTable} className="flex gap-2 items-end bg-white border border-zinc-200 p-3 rounded-xl shadow-sm">
                <input
                  type="text"
                  required
                  placeholder="Nome (Ex: Mesa 05)"
                  value={newTable.name}
                  onChange={e => setNewTable({...newTable, name: e.target.value})}
                  className="px-2.5 py-1 text-xs bg-zinc-50 border border-zinc-200 rounded-lg"
                />
                <input
                  type="number"
                  required
                  min="2"
                  max="20"
                  placeholder="Lugar"
                  value={newTable.capacity}
                  onChange={e => setNewTable({...newTable, capacity: Number(e.target.value)})}
                  className="px-2 py-1 text-xs bg-zinc-50 border border-zinc-200 rounded-lg w-16"
                />
                <button
                  type="submit"
                  className="bg-zinc-900 text-white hover:bg-zinc-800 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-all"
                >
                  + Criar Mesa
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Seated tables grid */}
              <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                {eventTables.map(tbl => {
                  const tableGuests = eventGuests.filter(g => g.tableId === tbl.id && g.status === 'confirmado');
                  const currentGuestsCount = tableGuests.reduce((acc, g) => acc + 1 + g.companionsCount, 0);
                  const isOverloaded = currentGuestsCount > tbl.capacity;

                  return (
                    <div key={tbl.id} className="bg-white border border-zinc-200 p-4 rounded-xl shadow-sm space-y-3 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start">
                          <div className="flex-1 mr-2">
                            {editingTableId === tbl.id ? (
                              <div className="space-y-2 bg-zinc-50 p-2.5 rounded-lg border border-zinc-200">
                                <label className="text-[10px] font-bold text-zinc-500 block">Nome da Mesa:</label>
                                <input
                                  type="text"
                                  value={editingTableName}
                                  onChange={e => setEditingTableName(e.target.value)}
                                  className="px-2 py-1 text-xs bg-white border border-zinc-200 rounded w-full font-semibold text-zinc-900"
                                />
                                <label className="text-[10px] font-bold text-zinc-500 block mt-1">Capacidade (Lugares):</label>
                                <input
                                  type="number"
                                  min="2"
                                  max="50"
                                  value={editingTableCapacity}
                                  onChange={e => setEditingTableCapacity(Number(e.target.value))}
                                  className="px-2 py-1 text-xs bg-white border border-zinc-200 rounded w-20 text-center font-mono"
                                />
                                <div className="flex gap-1.5 pt-1">
                                  <button
                                    onClick={() => handleSaveTableEdit(tbl.id)}
                                    className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 text-white text-[10px] font-bold rounded cursor-pointer transition-all"
                                  >
                                    Gravar
                                  </button>
                                  <button
                                    onClick={() => setEditingTableId(null)}
                                    className="px-2.5 py-1 bg-zinc-200 hover:bg-zinc-300 text-zinc-700 text-[10px] font-bold rounded cursor-pointer transition-all"
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div>
                                <div className="flex items-center gap-1.5 group/title">
                                  <h4 className="font-semibold text-sm text-zinc-900">{tbl.name}</h4>
                                  <button
                                    onClick={() => {
                                      setEditingTableId(tbl.id);
                                      setEditingTableName(tbl.name);
                                      setEditingTableCapacity(tbl.capacity);
                                    }}
                                    className="p-1 text-zinc-400 hover:text-zinc-600 rounded transition-colors cursor-pointer"
                                    title="Personalizar nome da mesa"
                                  >
                                    <Edit2 className="w-3 h-3" />
                                  </button>
                                </div>
                                <span className={`text-[10px] font-mono mt-0.5 inline-block px-1.5 py-0.5 rounded font-medium ${isOverloaded ? 'bg-rose-50 text-rose-600' : 'bg-zinc-50 text-zinc-500'}`}>
                                  Ocupação: {currentGuestsCount} / {tbl.capacity} Lugares
                                </span>
                              </div>
                            )}
                          </div>
                          {editingTableId !== tbl.id && (
                            <button
                              onClick={() => handleDeleteTable(tbl.id)}
                              className="p-1 text-zinc-400 hover:text-rose-500 rounded transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        {/* List of seated in this table */}
                        <div className="mt-3 space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                          {tableGuests.length === 0 ? (
                            <p className="text-[10px] text-zinc-400 text-center py-4 italic">Sem convidados nesta mesa.</p>
                          ) : (
                            tableGuests.map(g => (
                              <div key={g.id} className="flex justify-between items-center text-xs bg-zinc-50 px-2 py-1.5 rounded-lg border border-zinc-100">
                                <span className="truncate max-w-[130px]" title={`${g.name} (+${g.companionsCount})`}>
                                  {g.name} <span className="text-[10px] text-zinc-400">({g.companionsCount > 0 ? `+${g.companionsCount}` : 'Indiv'})</span>
                                </span>
                                <button
                                  onClick={() => handleAssignGuestToTable(g.id, null)}
                                  className="text-[10px] font-semibold text-zinc-400 hover:text-rose-600 cursor-pointer"
                                >
                                  Retirar
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Unseated guests bucket */}
              <div className="bg-white border border-zinc-200 p-5 rounded-xl shadow-sm space-y-3 h-[450px] flex flex-col justify-between">
                <div>
                  <h4 className="font-semibold text-xs text-zinc-500 uppercase tracking-wider font-mono">Convidados por Alocar</h4>
                  <p className="text-[10px] text-zinc-400 mt-0.5">Mostra apenas os convidados com presença confirmada.</p>
                  
                  <div className="mt-3 space-y-2 overflow-y-auto max-h-[320px] pr-1">
                    {eventGuests.filter(g => g.status === 'confirmado' && !g.tableId).length === 0 ? (
                      <p className="text-xs text-zinc-400 text-center py-8">Todos os convidados confirmados já têm mesa atribuída!</p>
                    ) : (
                      eventGuests
                        .filter(g => g.status === 'confirmado' && !g.tableId)
                        .map(g => (
                          <div key={g.id} className="p-2 border border-zinc-100 rounded-lg bg-zinc-50 flex justify-between items-center text-xs">
                            <div>
                              <p className="font-semibold text-zinc-800">{g.name}</p>
                              <span className="text-[10px] text-zinc-400">Total: {1 + g.companionsCount} pessoas</span>
                            </div>

                            <select
                              onChange={e => handleAssignGuestToTable(g.id, e.target.value)}
                              defaultValue=""
                              className="px-1.5 py-1 bg-white border border-zinc-200 text-[10px] rounded focus:outline-none cursor-pointer"
                            >
                              <option value="" disabled>Sentar...</option>
                              {eventTables.map(t => (
                                <option key={t.id} value={t.id}>{t.name}</option>
                              ))}
                            </select>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 5. REMINDERS & AUTOMATED WHATSAPP SIMULATOR */}
        {activeTab === 'reminders' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-zinc-950">Sistema de Lembretes Automáticos</h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Configure os disparadores e simule o envio de mensagens automatizadas aos seus convidados.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Templates configs */}
              <div className="lg:col-span-2 space-y-4">
                <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm p-6 space-y-4">
                  <h4 className="font-semibold text-sm text-zinc-900 border-b border-zinc-100 pb-2">Templates de Mensagens Ativas</h4>
                  
                  <div className="space-y-4">
                    {eventReminders.map(rem => (
                      <div key={rem.id} className="border border-zinc-100 p-4 rounded-xl bg-zinc-50/50 space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-semibold text-zinc-900 bg-zinc-100 px-2 py-0.5 rounded-lg border border-zinc-200">
                            {rem.daysBefore === 30 && '30 Dias Antes'}
                            {rem.daysBefore === 7 && '7 Dias Antes'}
                            {rem.daysBefore === 1 && '1 Dia Antes'}
                            {rem.daysBefore === 0 && 'No Próprio Dia'}
                          </span>
                          
                          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={rem.active}
                              onChange={(e) => {
                                const updated = reminders.map(r => {
                                  if (r.id === rem.id) return { ...r, active: e.target.checked };
                                  return r;
                                });
                                onUpdateReminders(updated);
                                triggerToast('Estado do lembrete atualizado.');
                              }}
                              className="w-3.5 h-3.5 accent-zinc-900" 
                            />
                            Ativar automatismo
                          </label>
                        </div>
                        <p className="text-xs text-zinc-700 font-mono bg-white p-2.5 rounded-lg border border-zinc-100 leading-relaxed whitespace-pre-wrap">
                          {rem.messageTemplate}
                        </p>
                        <div className="flex justify-between text-[10px] text-zinc-400 font-mono">
                          <span>Variáveis: {`{NOME_CONVIDADO}, {CODIGO_QR}, {LINK_CONVITE}, {LINK_QR_CODE}, {LINK_MAPS}, {LOCALIZACAO}, {HORARIO}, {DRESS_CODE}`}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 7-Day Auto Campaign Dispatcher Panel */}
                <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-100 rounded-2xl shadow-sm p-6 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-sm text-indigo-950 flex items-center gap-1.5">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                        Campanha Inteligente de 7 Dias (Disparo Automático)
                      </h4>
                      <p className="text-[11px] text-indigo-700/85 mt-1">
                        Dispara o lembrete automatizado de 1 semana para todos os convidados confirmados. O sistema gera automaticamente os links individuais com imagem de <strong>QR Code</strong> e de <strong>localização GPS</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white/80 border border-indigo-100/60 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <span className="text-[10px] text-zinc-500 font-semibold block uppercase tracking-wider font-mono">Elegíveis p/ Envio Automatizado</span>
                      <span className="font-bold text-sm text-zinc-900 font-mono flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4 text-emerald-600" />
                        {eventGuests.filter(g => g.status === 'confirmado').length} Convidados Confirmados
                      </span>
                    </div>
                    
                    <button
                      onClick={handleTrigger7DayCampaign}
                      className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-lg shadow-sm hover:shadow transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      🚀 Disparar Campanha de 7 Dias
                    </button>
                  </div>
                  
                  <div className="text-[10px] text-zinc-400/80 italic font-mono flex items-center gap-1 leading-normal">
                    <span>* Garante que o número de WhatsApp está inserido. O sistema gera os QR Codes e os links de GPS de forma dinâmica para cada mensagem.</span>
                  </div>
                </div>

                {/* Simulated Logs table */}
                <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm p-5 space-y-3">
                  <h4 className="font-semibold text-xs text-zinc-400 uppercase tracking-wider font-mono">Histórico de Mensagens WhatsApp Enviadas</h4>
                  <div className="overflow-y-auto max-h-[180px] space-y-2 pr-1">
                    {eventLogs.length === 0 ? (
                      <p className="text-xs text-zinc-500 text-center py-4 italic">Nenhum log de disparo encontrado.</p>
                    ) : (
                      eventLogs
                        .sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                        .map(log => (
                          <div key={log.id} className="p-3 border border-zinc-100 rounded-lg text-xs flex justify-between items-center bg-zinc-50/55 gap-3">
                            <div className="space-y-1 flex-1 min-w-0">
                              <p className="font-semibold text-zinc-800 flex items-center gap-1.5 truncate">
                                {log.guestName} <span className="font-normal text-[10px] text-zinc-400 font-mono">({log.phone})</span>
                              </p>
                              <p className="text-zinc-600 font-mono text-[10px] truncate" title={log.message}>
                                {log.message}
                              </p>
                              <span className="text-[9px] text-zinc-400 block font-mono">
                                {new Date(log.timestamp).toLocaleTimeString('pt-PT')}
                              </span>
                            </div>
                            <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                              <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded text-[9px] font-mono">
                                ENVIADO
                              </span>
                              <a
                                href={`https://api.whatsapp.com/send?phone=${log.phone.replace(/[^0-9]/g, '')}&text=${encodeURIComponent(log.message)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[9px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                title="Abrir esta mensagem no WhatsApp Web"
                              >
                                <Globe className="w-2.5 h-2.5" />
                                <span>Real WhatsApp</span>
                              </a>
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              </div>

              {/* Phone Mockup Simulator */}
              <div className="bg-zinc-900 text-white rounded-[32px] p-4 shadow-xl border-4 border-zinc-800 w-full max-w-sm mx-auto flex flex-col justify-between min-h-[500px] font-sans">
                {/* Mock Phone Notch & Header */}
                <div className="flex justify-between items-center text-[10px] text-zinc-400 px-3 pb-2 border-b border-zinc-800">
                  <span className="font-semibold">09:41</span>
                  <div className="w-20 h-4 bg-zinc-850 rounded-full border border-zinc-800 flex items-center justify-center">
                    <span className="w-1.5 h-1.5 bg-zinc-950 rounded-full inline-block"></span>
                  </div>
                  <span className="font-mono text-emerald-500 font-bold">5G</span>
                </div>

                {/* Phone screen body */}
                <div className="flex-1 bg-[#ECE5DD] text-zinc-800 p-3 space-y-3 overflow-y-auto max-h-[350px] no-scrollbar">
                  {/* WhatsApp contact header bar */}
                  <div className="bg-[#075E54] text-white p-2 rounded-lg -mx-1 -mt-1 flex items-center gap-2 shadow-sm">
                    <img src={event.logoUrl} className="w-7 h-7 rounded-full object-cover" />
                    <div>
                      <p className="text-xs font-bold leading-none">{event.name}</p>
                      <span className="text-[9px] text-emerald-200">online</span>
                    </div>
                  </div>

                  {/* Chat message bubbles */}
                  <div className="space-y-2">
                    <div className="bg-white text-[10px] p-2 rounded-lg shadow-xs max-w-[85%] border border-zinc-200/50 leading-relaxed">
                      Olá! Este é o workspace de simulação de disparo do WhatsApp do seu evento.
                    </div>

                    {whatsappMockSelectedGuest && (() => {
                      const guestObj = eventGuests.find(g => g.id === whatsappMockSelectedGuest);
                      if (!guestObj) return null;

                      let text = whatsappMockCustomMessage;
                      if (!text) {
                        if (whatsappMockSelectedTemplate === 'confirmacao') {
                          text = `Olá ${guestObj.name}. A tua presença foi confirmada. Segue o teu QR Code: ${guestObj.qrCode}. Mostra este código na entrada Quinta da Lapinha, Sintra.`;
                        } else {
                          const matchedRem = eventReminders.find(r => r.daysBefore === Number(whatsappMockSelectedTemplate));
                          text = matchedRem ? parseMessageVariables(matchedRem.messageTemplate, guestObj) : `Mensagem para ${guestObj.name}`;
                        }
                      }

                      const hasQrCode = text.includes('{LINK_QR_CODE}') || text.includes('QR Code') || text.includes('api.qrserver.com') || text.includes(guestObj.qrCode);
                      const hasLocation = text.includes('{LINK_MAPS}') || text.includes('maps.google.com') || text.includes('Quinta da Lapinha');

                      return (
                        <div className="bg-[#DCF8C6] text-zinc-800 text-[10.5px] p-2.5 rounded-lg shadow-sm max-w-[90%] ml-auto border border-emerald-100 leading-relaxed font-sans space-y-2">
                          <div className="whitespace-pre-wrap">{text}</div>
                          
                          {/* Dynamic QR Code Image Preview Attachment */}
                          {hasQrCode && (
                            <div className="bg-white p-2 rounded-lg border border-emerald-100 flex flex-col items-center shadow-xs">
                              <p className="text-[8px] font-bold text-emerald-700 uppercase tracking-wider font-mono mb-1">Anexo: Passe de Entrada QR Code</p>
                              <img
                                src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(guestObj.qrCode)}`}
                                alt="WhatsApp QR Preview"
                                className="w-24 h-24 object-contain"
                              />
                              <span className="text-[8px] text-zinc-400 font-mono mt-1 font-semibold">{guestObj.qrCode}</span>
                            </div>
                          )}

                          {/* Dynamic GPS Map Link Banner */}
                          {hasLocation && (
                            <div className="bg-white rounded-lg border border-zinc-200 overflow-hidden shadow-xs text-left">
                              <div className="h-16 bg-sky-100 relative flex items-center justify-center">
                                {/* Map decoration */}
                                <div className="absolute inset-0 opacity-40 bg-[radial-gradient(#0284c7_1px,transparent_1px)] [background-size:16px_16px]"></div>
                                <div className="w-6 h-6 rounded-full bg-rose-500 flex items-center justify-center text-white font-bold text-xs animate-bounce">📍</div>
                              </div>
                              <div className="p-1.5 space-y-0.5">
                                <p className="text-[9px] font-bold text-zinc-850 truncate">Quinta da Lapinha, Sintra</p>
                                <p className="text-[8px] text-zinc-500 font-mono">maps.google.com/?q=Quinta+da+Lapinha</p>
                              </div>
                            </div>
                          )}

                          <span className="text-[8px] text-zinc-400 block text-right mt-1 font-mono">
                            09:41 ✓✓
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Actions simulator inputs */}
                <div className="bg-zinc-850 p-2.5 rounded-2xl space-y-2 border border-zinc-800">
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={whatsappMockSelectedGuest}
                      onChange={e => {
                        setWhatsappMockSelectedGuest(e.target.value);
                        setWhatsappMockCustomMessage('');
                      }}
                      className="bg-zinc-800 border border-zinc-700 text-[10px] text-zinc-200 px-2 py-1.5 rounded focus:outline-none cursor-pointer w-full"
                    >
                      <option value="" disabled>Convidado...</option>
                      {eventGuests.map(g => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </select>

                    <select
                      value={whatsappMockSelectedTemplate}
                      onChange={e => {
                        setWhatsappMockSelectedTemplate(e.target.value);
                        setWhatsappMockCustomMessage('');
                      }}
                      className="bg-zinc-800 border border-zinc-700 text-[10px] text-zinc-200 px-2 py-1.5 rounded focus:outline-none cursor-pointer w-full"
                    >
                      <option value="confirmacao">Confirmação Presença</option>
                      {eventReminders.map(rem => (
                        <option key={rem.id} value={rem.daysBefore.toString()}>
                          Lembrete {rem.daysBefore} Dias
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    onClick={handleSendSimulatedWhatsApp}
                    className="w-full bg-[#128C7E] hover:bg-[#075E54] text-white font-semibold text-xs py-2 rounded-lg shadow transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Enviar WhatsApp Teste
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 6. GIFTS & MEDIA */}
        {activeTab === 'gifts' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Gift Registry (Left Col) */}
            <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm p-6 space-y-4">
              <div className="border-b border-zinc-100 pb-3 flex justify-between items-center">
                <div>
                  <h4 className="font-semibold text-sm text-zinc-950 flex items-center gap-2">
                    <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                    Lista de Presentes de Casamento
                  </h4>
                  <p className="text-xs text-zinc-500">Adicione cotas ou presentes e acompanhe compras.</p>
                </div>

                <form onSubmit={handleAddGift} className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    placeholder="Ex: Micro-ondas"
                    value={newGift.name}
                    onChange={e => setNewGift({...newGift, name: e.target.value})}
                    className="px-2 py-1 bg-zinc-50 border border-zinc-200 text-xs rounded-lg"
                  />
                  <input
                    type="number"
                    required
                    placeholder="€"
                    value={newGift.price}
                    onChange={e => setNewGift({...newGift, price: e.target.value})}
                    className="px-2 py-1 bg-zinc-50 border border-zinc-200 text-xs rounded-lg w-16"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 text-white text-xs rounded-lg cursor-pointer"
                  >
                    + Add
                  </button>
                </form>
              </div>

              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {!event.presents || event.presents.length === 0 ? (
                  <p className="text-xs text-zinc-500 text-center py-8 italic">Nenhum presente na lista ainda.</p>
                ) : (
                  event.presents.map(item => (
                    <div key={item.id} className="p-3 border border-zinc-100 rounded-xl bg-zinc-50/50 flex justify-between items-center text-xs">
                      <div>
                        <p className="font-semibold text-zinc-800">{item.name}</p>
                        <p className="text-[10px] text-zinc-500">Valor: {item.price} €</p>
                      </div>

                      <div className="flex items-center gap-2">
                        {item.boughtBy ? (
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded text-[9px] font-medium uppercase font-mono">
                            Comprado por: {item.boughtBy}
                          </span>
                        ) : (
                          <span className="text-[10px] text-zinc-400">Pendente</span>
                        )}

                        <button
                          onClick={() => handleDeleteGift(item.id)}
                          className="p-1 hover:bg-zinc-150 text-zinc-400 hover:text-rose-500 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Collaborative Gallery (Right Col) */}
            <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm p-6 space-y-5">
              <div className="border-b border-zinc-100 pb-3">
                <h4 className="font-semibold text-sm text-zinc-950 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-indigo-500" />
                  Galeria do Evento (Fotos & Vídeos dos Clientes)
                </h4>
                <p className="text-xs text-zinc-500 mt-0.5">Gerencie os arquivos de mídia (fotos e vídeos) compartilhados pelos clientes e convidados.</p>
              </div>

              {/* Add Media to Gallery Form */}
              <div className="bg-zinc-50 p-4 border border-zinc-150 rounded-xl space-y-3">
                <div className="text-xs font-bold text-zinc-800">Carregar Mídias da Galeria do Dispositivo</div>
                
                {/* Author Input */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-600 block">Autor / Quem postou</label>
                  <input 
                    type="text" 
                    placeholder="Ex: Clara Costa (Anfitrião)"
                    value={galleryAuthor}
                    onChange={e => setGalleryAuthor(e.target.value)}
                    className="w-full px-2 py-1.5 bg-white border border-zinc-200 text-xs rounded-lg"
                  />
                </div>

                {/* Primary Multi-File Upload Button */}
                <div className="border-2 border-dashed border-zinc-200 bg-white hover:bg-zinc-100 hover:border-zinc-400 rounded-xl p-5 text-center transition-all cursor-pointer relative group">
                  <input 
                    type="file" 
                    multiple
                    accept="image/*,video/*" 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={handleMultipleFilesUpload}
                  />
                  <Upload className="w-6 h-6 mx-auto text-zinc-400 group-hover:text-zinc-600 mb-1.5 transition-colors animate-bounce" />
                  <span className="text-xs font-bold text-zinc-950 block">Escolher Fotos ou Vídeos da Galeria</span>
                  <span className="text-[10px] text-zinc-400 block mt-0.5">Pode selecionar múltiplos arquivos em simultâneo!</span>
                </div>

                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-zinc-200"></div>
                  <span className="flex-shrink mx-3 text-[9px] text-zinc-400 font-bold uppercase">Ou adicione por link direto</span>
                  <div className="flex-grow border-t border-zinc-200"></div>
                </div>

                <form onSubmit={handleAddMediaToGallery} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-zinc-600 block">Tipo de Mídia</label>
                      <div className="flex gap-3 pt-1">
                        <label className="flex items-center gap-1 text-xs text-zinc-700 cursor-pointer font-medium">
                          <input 
                            type="radio" 
                            name="mediaType" 
                            checked={galleryType === 'image'}
                            onChange={() => setGalleryType('image')}
                            className="accent-zinc-900"
                          />
                          Foto
                        </label>
                        <label className="flex items-center gap-1 text-xs text-zinc-700 cursor-pointer font-medium">
                          <input 
                            type="radio" 
                            name="mediaType" 
                            checked={galleryType === 'video'}
                            onChange={() => setGalleryType('video')}
                            className="accent-zinc-900"
                          />
                          Vídeo
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-zinc-600 block">URL do Ficheiro (Link Direto)</label>
                    <input 
                      type="text" 
                      required
                      placeholder={galleryType === 'video' ? 'Ex: https://www.w3schools.com/html/mov_bbb.mp4' : 'Ex: https://images.unsplash.com/...'}
                      value={galleryUrl}
                      onChange={e => setGalleryUrl(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-zinc-200 text-xs rounded-lg font-mono text-[11px]"
                    />
                  </div>

                  {/* Pre-fill Presets Buttons */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="text-[9px] text-zinc-400 self-center font-semibold">Presets de teste:</span>
                    {galleryType === 'image' ? (
                      <>
                        <button 
                          type="button" 
                          onClick={() => setGalleryUrl('https://images.unsplash.com/photo-1469371670807-013ccf25f16a?w=600&fit=crop&q=80')} 
                          className="px-2 py-0.5 bg-zinc-200 hover:bg-zinc-300 rounded text-[9px] font-medium cursor-pointer"
                        >
                          Casamento 1
                        </button>
                        <button 
                          type="button" 
                          onClick={() => setGalleryUrl('https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&fit=crop&q=80')} 
                          className="px-2 py-0.5 bg-zinc-200 hover:bg-zinc-300 rounded text-[9px] font-medium cursor-pointer"
                        >
                          Casamento 2
                        </button>
                      </>
                    ) : (
                      <>
                        <button 
                          type="button" 
                          onClick={() => setGalleryUrl('https://www.w3schools.com/html/mov_bbb.mp4')} 
                          className="px-2 py-0.5 bg-zinc-200 hover:bg-zinc-300 rounded text-[9px] font-medium cursor-pointer"
                        >
                          Vídeo Demo
                        </button>
                      </>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-zinc-600 block">Legenda (Opcional)</label>
                    <input 
                      type="text" 
                      placeholder="Legenda da foto/vídeo..."
                      value={galleryCaption}
                      onChange={e => setGalleryCaption(e.target.value)}
                      className="w-full px-2 py-1 bg-white border border-zinc-200 text-xs rounded-lg"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs rounded-lg cursor-pointer shadow-xs transition-colors"
                  >
                    Adicionar por Link
                  </button>
                </form>
              </div>

              {/* Media List / Grid */}
              {!event.gallery || event.gallery.length === 0 ? (
                <div className="text-center py-12 bg-zinc-50 border border-dashed border-zinc-200 rounded-xl">
                  <p className="text-xs text-zinc-500">Nenhuma foto ou vídeo enviada ainda.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {event.gallery.map(img => (
                    <div 
                      key={img.id} 
                      onClick={() => setSelectedLightboxItem(img)}
                      className="border border-zinc-100 rounded-xl overflow-hidden shadow-xs relative group bg-zinc-950 flex flex-col justify-between cursor-pointer hover:border-zinc-300 transition-all duration-300"
                    >
                      <div className="relative w-full h-28 bg-black flex items-center justify-center overflow-hidden">
                        {img.type === 'video' ? (
                          <div className="w-full h-full relative">
                            <video 
                              src={img.url} 
                              className="w-full h-full object-cover pointer-events-none" 
                              preload="metadata"
                            />
                            <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                              <Maximize2 className="w-4 h-4 text-white" />
                            </div>
                          </div>
                        ) : (
                          <div className="w-full h-full relative overflow-hidden">
                            <img 
                              src={img.url} 
                              loading="lazy"
                              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" 
                              alt={img.caption || 'Foto da Galeria'}
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 flex items-center justify-center transition-colors duration-300">
                              <Maximize2 className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                            </div>
                          </div>
                        )}
                        
                        {/* Type Icon indicator tag */}
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-black/60 text-[8px] font-bold text-white rounded backdrop-blur-xs uppercase font-mono tracking-wider z-10">
                          {img.type || 'image'}
                        </span>

                        {/* Delete/Moderate button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteMediaFromGallery(img.id);
                          }}
                          className="absolute top-1.5 right-1.5 p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-md transition-all shadow-md cursor-pointer opacity-0 group-hover:opacity-100 z-15"
                          title="Eliminar esta mídia da galeria"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="bg-zinc-900 p-2 text-[9px] text-zinc-200">
                        <div className="flex justify-between font-mono font-medium">
                          <span className="truncate max-w-[80px]">De: {img.author}</span>
                          <span className="text-zinc-400">{new Date(img.createdAt).toLocaleDateString('pt-PT', {day:'2-digit', month:'2-digit'})}</span>
                        </div>
                        {img.caption && (
                          <p className="text-zinc-400 mt-1 truncate text-[8.5px] italic">"{img.caption}"</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 7. FINANCIAL ORÇAMENTO CONTROL */}
        {activeTab === 'finances' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* expenses logger */}
            <div className="lg:col-span-2 bg-white border border-zinc-200 rounded-2xl shadow-sm p-6 space-y-4">
              <div className="border-b border-zinc-100 pb-3 flex justify-between items-center">
                <div>
                  <h4 className="font-semibold text-sm text-zinc-950 flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-zinc-700" />
                    Registo Financeiro & Orçamento
                  </h4>
                  <p className="text-xs text-zinc-500">Controle pagamentos de fornecedores e custos.</p>
                </div>
              </div>

              <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                {!event.finances || event.finances.length === 0 ? (
                  <p className="text-xs text-zinc-500 text-center py-8 italic">Nenhum custo registado.</p>
                ) : (
                  event.finances.map(f => (
                    <div key={f.id} className="p-3 border border-zinc-100 rounded-xl bg-zinc-50/50 flex justify-between items-center text-xs">
                      <div>
                        <p className="font-semibold text-zinc-800">{f.description}</p>
                        <span className="text-[10px] text-zinc-400 font-mono">Categoria: {f.category}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-semibold font-mono text-zinc-900">{f.value} €</span>
                        
                        <button
                          onClick={() => handleToggleExpenseStatus(f.id)}
                          className={`px-2 py-0.5 text-[9px] font-mono font-semibold rounded cursor-pointer ${
                            f.status === 'pago' 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {f.status.toUpperCase()}
                        </button>

                        <button
                          onClick={() => handleDeleteExpense(f.id)}
                          className="p-1 hover:bg-zinc-100 text-zinc-400 hover:text-rose-500 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* budget breakdown */}
            <div className="space-y-4">
              <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm p-5 space-y-4 h-fit">
                <h4 className="font-semibold text-xs text-zinc-400 uppercase tracking-wider font-mono border-b border-zinc-100 pb-2">Resumo Financeiro</h4>
                
                {(() => {
                  const items = event.finances || [];
                  const totalBudget = items.reduce((acc, f) => acc + f.value, 0);
                  const totalPaid = items.filter(f => f.status === 'pago').reduce((acc, f) => acc + f.value, 0);
                  const totalPending = totalBudget - totalPaid;

                  return (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-3 text-center">
                        <div className="bg-zinc-50 p-2.5 border border-zinc-100 rounded-lg">
                          <span className="text-[9px] text-zinc-400 font-mono uppercase block">Total Pago</span>
                          <span className="text-sm font-bold text-emerald-600 font-mono">{totalPaid} €</span>
                        </div>
                        <div className="bg-zinc-50 p-2.5 border border-zinc-100 rounded-lg">
                          <span className="text-[9px] text-zinc-400 font-mono uppercase block">Total Pendente</span>
                          <span className="text-sm font-bold text-rose-500 font-mono">{totalPending} €</span>
                        </div>
                      </div>

                      <div className="bg-zinc-900 text-white p-3.5 rounded-xl text-center border border-zinc-800 shadow-sm">
                        <span className="text-[9px] text-zinc-400 font-mono uppercase block tracking-wider">Investimento Geral</span>
                        <span className="text-xl font-bold font-mono">{totalBudget} €</span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Add Expense Form */}
              <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm p-5 h-fit">
                <h4 className="font-semibold text-xs text-zinc-950 border-b border-zinc-100 pb-2">Registar Nova Despesa</h4>
                <form onSubmit={handleAddExpense} className="space-y-3 mt-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-600">Descrição do Custo</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: DJ de Abertura"
                      value={newExpense.description}
                      onChange={e => setNewExpense({...newExpense, description: e.target.value})}
                      className="w-full px-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-zinc-600">Valor (€)</label>
                      <input
                        type="number"
                        required
                        placeholder="Ex: 500"
                        value={newExpense.value}
                        onChange={e => setNewExpense({...newExpense, value: e.target.value})}
                        className="w-full px-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-medium text-zinc-600">Categoria</label>
                      <select
                        value={newExpense.category}
                        onChange={e => setNewExpense({...newExpense, category: e.target.value})}
                        className="w-full px-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg cursor-pointer"
                      >
                        <option value="Espaço">Espaço</option>
                        <option value="Alimentação">Alimentação</option>
                        <option value="Decoração">Decoração</option>
                        <option value="Entretenimento">Entretenimento</option>
                        <option value="Fotografia">Fotografia/Audiovisual</option>
                        <option value="Geral">Outros</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex gap-4 pt-1.5">
                    <label className="flex items-center gap-2 text-xs text-zinc-600 cursor-pointer">
                      <input
                        type="radio"
                        name="expenseStatus"
                        checked={newExpense.status === 'pago'}
                        onChange={() => setNewExpense({...newExpense, status: 'pago'})}
                        className="w-3.5 h-3.5 accent-zinc-900"
                      />
                      Pago
                    </label>
                    <label className="flex items-center gap-2 text-xs text-zinc-600 cursor-pointer">
                      <input
                        type="radio"
                        name="expenseStatus"
                        checked={newExpense.status === 'pendente'}
                        onChange={() => setNewExpense({...newExpense, status: 'pendente'})}
                        className="w-3.5 h-3.5 accent-zinc-900"
                      />
                      Pendente
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs rounded-lg shadow-sm cursor-pointer transition-all"
                  >
                    Registar Custo
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'google_drive' && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm space-y-6">
              
              {/* Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-100 pb-5">
                <div>
                  <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                    <Cloud className="w-5 h-5 text-blue-500" />
                    Sincronização & Integração Google Drive
                  </h2>
                  <p className="text-xs text-zinc-500 mt-1">
                    Crie backups, exporte dados e sincronize fotos e vídeos da galeria do seu evento de forma segura.
                  </p>
                </div>

                {/* Connection Status Badge */}
                <div>
                  {gDriveToken ? (
                    <div className="flex items-center gap-3 bg-zinc-50 border border-zinc-200 px-4 py-2 rounded-xl">
                      {gDriveUser?.photoURL ? (
                        <img 
                          src={gDriveUser.photoURL} 
                          alt="Foto de perfil do Google" 
                          className="w-8 h-8 rounded-full border border-zinc-200"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-8 h-8 bg-zinc-200 text-zinc-700 font-bold rounded-full flex items-center justify-center text-xs font-mono">
                          {gDriveUser?.displayName?.charAt(0) || 'G'}
                        </div>
                      )}
                      <div className="text-left">
                        <p className="text-[11px] font-bold text-zinc-900 truncate max-w-[150px]">
                          {gDriveUser?.displayName || 'Utilizador Conectado'}
                        </p>
                        <p className="text-[10px] text-zinc-500 truncate max-w-[150px]">
                          {gDriveUser?.email}
                        </p>
                      </div>
                      <button
                        onClick={handleGDriveSignOut}
                        disabled={gDriveLoading || syncingGallery}
                        className="ml-2 px-2.5 py-1 text-[10px] font-bold bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-lg transition-colors cursor-pointer"
                      >
                        Sair
                      </button>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-800 text-[11px] font-semibold rounded-full border border-amber-200">
                      <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse" />
                      Não Conectado
                    </span>
                  )}
                </div>
              </div>

              {/* Login screen if not logged in */}
              {!gDriveToken && (
                <div className="py-10 text-center max-w-lg mx-auto space-y-6">
                  <div className="mx-auto w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shadow-inner">
                    <Cloud className="w-8 h-8" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-zinc-950">Conecte a sua Conta Google</h3>
                    <p className="text-xs text-zinc-500 leading-relaxed">
                      Para usar os recursos do Google Drive, precisará de conceder permissão para que o EventHub interaja com o seu armazenamento em nuvem. As suas mídias e cópias de segurança serão guardadas numa pasta privada criada por si.
                    </p>
                  </div>

                  <button
                    onClick={handleGDriveSignIn}
                    disabled={gDriveLoading}
                    className="gsi-material-button mx-auto shadow-sm hover:shadow transition-all cursor-pointer"
                  >
                    <div className="gsi-material-button-state"></div>
                    <div className="gsi-material-button-content-wrapper">
                      <div className="gsi-material-button-icon">
                        <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 24 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                        </svg>
                      </div>
                      <span className="gsi-material-button-contents text-xs font-semibold text-zinc-700">Conectar com o Google</span>
                    </div>
                  </button>
                </div>
              )}

              {/* Connected Operations Panel */}
              {gDriveToken && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Operation 1: JSON Full Backup */}
                  <div className="border border-zinc-150 p-5 rounded-xl space-y-4 flex flex-col justify-between hover:shadow-sm transition-all bg-zinc-50/50">
                    <div className="space-y-2">
                      <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center animate-pulse">
                        <Download className="w-5 h-5" />
                      </div>
                      <h4 className="text-sm font-bold text-zinc-900">Cópias de Segurança (.json)</h4>
                      <p className="text-xs text-zinc-500 leading-relaxed">
                        Crie e guarde uma cópia de segurança completa do seu evento no Google Drive. Esta cópia inclui convidados, mesas, finanças e lembretes configurados.
                      </p>
                    </div>
                    <button
                      onClick={handleGDriveExportBackup}
                      disabled={gDriveLoading || syncingGallery}
                      className="w-full mt-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-zinc-300 text-white font-bold text-xs rounded-lg shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Fazer Backup de Segurança (.json)
                    </button>
                  </div>

                  {/* Operation 2: CSV Export */}
                  <div className="border border-zinc-150 p-5 rounded-xl space-y-4 flex flex-col justify-between hover:shadow-sm transition-all bg-zinc-50/50">
                    <div className="space-y-2">
                      <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center">
                        <FileText className="w-5 h-5" />
                      </div>
                      <h4 className="text-sm font-bold text-zinc-900">Exportar Planilha de Convidados</h4>
                      <p className="text-xs text-zinc-500 leading-relaxed">
                        Gere uma planilha CSV contendo toda a lista de convidados atualizada com número de acompanhantes, mesa, estado RSVP e notas.
                      </p>
                    </div>
                    <button
                      onClick={handleGDriveExportCSV}
                      disabled={gDriveLoading || syncingGallery}
                      className="w-full mt-3 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-300 text-white font-bold text-xs rounded-lg shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Exportar Convidados (.csv)
                    </button>
                  </div>

                  {/* Operation 3: Sync Gallery Photos */}
                  <div className="border border-zinc-150 p-5 rounded-xl space-y-4 flex flex-col justify-between hover:shadow-sm transition-all bg-zinc-50/50 md:col-span-2">
                    <div className="space-y-2">
                      <div className="w-10 h-10 bg-pink-50 text-pink-600 rounded-lg flex items-center justify-center">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                      <h4 className="text-sm font-bold text-zinc-900">Sincronizar Galeria do Casamento / Evento</h4>
                      <p className="text-xs text-zinc-500 leading-relaxed">
                        Crie uma pasta exclusiva chamada <code className="font-bold text-zinc-800">EventHub - {event.name} - Galeria</code> no seu Drive e carregue todas as {event.gallery?.length || 0} fotos enviadas pelos convidados até agora para ter um backup em alta resolução de tudo.
                      </p>
                      
                      {syncingGalleryProgress && (
                        <div className="mt-2 p-3 bg-zinc-900 text-zinc-200 rounded-lg font-mono text-[10px] space-y-1.5 border border-zinc-800">
                          <div className="flex justify-between items-center">
                            <span>{syncingGalleryProgress}</span>
                            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-ping" />
                          </div>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={handleGDriveSyncGallery}
                      disabled={gDriveLoading || syncingGallery || !event.gallery || event.gallery.length === 0}
                      className="w-full mt-3 py-2 bg-pink-600 hover:bg-pink-700 disabled:bg-zinc-300 text-white font-bold text-xs rounded-lg shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      {syncingGallery ? 'A Sincronizar Galeria...' : 'Sincronizar Fotos e Vídeos no Google Drive'}
                    </button>
                  </div>

                  {/* Operation 4: Import Guests from Google Drive */}
                  <div className="border border-zinc-150 p-5 rounded-xl space-y-4 md:col-span-2 bg-blue-50/20 border-dashed border-blue-200">
                    <div className="space-y-2">
                      <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
                        <Upload className="w-5 h-5" />
                      </div>
                      <h4 className="text-sm font-bold text-zinc-900">Importar Convidados de Ficheiro CSV do Drive</h4>
                      <p className="text-xs text-zinc-500 leading-relaxed">
                        Recupere ou importe novos convidados listando as planilhas CSV encontradas diretamente no seu Google Drive.
                      </p>
                    </div>

                    {gDriveFiles.length > 0 ? (
                      <div className="space-y-4 pt-2">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[11px] font-bold text-zinc-700 mb-1">Selecionar Ficheiro CSV:</label>
                            <select
                              value={selectedCSVFileId}
                              onChange={(e) => setSelectedCSVFileId(e.target.value)}
                              className="w-full text-xs p-2 bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                            >
                              {gDriveFiles.map((file) => (
                                <option key={file.id} value={file.id}>
                                  📁 {file.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-zinc-700 mb-1.5">Modo de Importação:</label>
                            <div className="flex items-center gap-4 text-xs h-8">
                              <label className="flex items-center gap-1.5 cursor-pointer text-zinc-700">
                                <input
                                  type="radio"
                                  name="gDriveImportMode"
                                  checked={importMode === 'append'}
                                  onChange={() => setImportMode('append')}
                                  className="accent-blue-600"
                                />
                                Adicionar aos existentes
                              </label>
                              <label className="flex items-center gap-1.5 cursor-pointer text-red-700">
                                <input
                                  type="radio"
                                  name="gDriveImportMode"
                                  checked={importMode === 'replace'}
                                  onChange={() => setImportMode('replace')}
                                  className="accent-red-600"
                                />
                                Substituir atuais
                              </label>
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={handleGDriveImportGuests}
                          disabled={gDriveLoading || syncingGallery || !selectedCSVFileId}
                          className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-300 text-white font-bold text-xs rounded-lg shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Importar Ficheiro Selecionado
                        </button>
                      </div>
                    ) : (
                      <div className="bg-zinc-50 border border-zinc-200 p-4 rounded-xl text-center">
                        <p className="text-xs text-zinc-500 font-mono">
                          Nenhum ficheiro CSV encontrado na raiz do seu Drive.
                        </p>
                        <p className="text-[10px] text-zinc-400 mt-1">
                          Dica: Exporte a lista atual acima e ela aparecerá aqui instantaneamente para novos testes!
                        </p>
                        <button
                          onClick={() => fetchDriveCSVFiles(gDriveToken)}
                          className="mt-2.5 px-3 py-1 bg-zinc-200 hover:bg-zinc-300 text-zinc-800 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                        >
                          Atualizar Ficheiros do Drive
                        </button>
                      </div>
                    )}
                  </div>

                </div>
              )}

            </div>
          </div>
        )}
        {/* Lightbox Preview Modal */}
        {selectedLightboxItem && (
          <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-fade-in">
            <button
              onClick={() => setSelectedLightboxItem(null)}
              className="absolute top-4 right-4 p-2.5 bg-white/10 hover:bg-white/25 text-white rounded-full transition-all cursor-pointer z-50 shadow-md"
              aria-label="Fechar"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Download media button */}
            <button
              onClick={() => {
                const link = document.createElement('a');
                link.href = selectedLightboxItem.url;
                link.target = '_blank';
                link.click();
              }}
              className="absolute top-4 left-4 px-3 py-2.5 bg-zinc-900/90 hover:bg-zinc-800 text-white rounded-xl transition-all cursor-pointer z-50 shadow-md flex items-center gap-1.5 text-xs font-semibold border border-zinc-700"
              title="Descarregar mídia"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Descarregar Ficheiro / QR Code</span>
            </button>

            <div className="relative max-w-4xl w-full max-h-[75vh] flex items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 shadow-2xl">
              {selectedLightboxItem.type === 'video' ? (
                <video
                  src={selectedLightboxItem.url}
                  className="max-w-full max-h-[75vh] object-contain rounded-lg"
                  controls
                  autoPlay
                />
              ) : (
                <img
                  src={selectedLightboxItem.url}
                  className="max-w-full max-h-[75vh] object-contain rounded-lg"
                  alt={selectedLightboxItem.caption || 'Visualização em tamanho real'}
                />
              )}
            </div>

            {/* Caption info under the photo */}
            <div className="mt-4 text-center max-w-xl text-white space-y-1.5 px-4 z-10">
              {selectedLightboxItem.caption ? (
                <p className="text-sm font-medium italic">"{selectedLightboxItem.caption}"</p>
              ) : (
                <p className="text-xs text-zinc-400 italic">Sem legenda</p>
              )}
              <div className="flex justify-center items-center gap-3 text-[11px] font-mono text-zinc-400">
                <span>Enviado por: <strong className="text-zinc-200">{selectedLightboxItem.author}</strong></span>
                <span>•</span>
                <span>{new Date(selectedLightboxItem.createdAt).toLocaleDateString('pt-PT')}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
