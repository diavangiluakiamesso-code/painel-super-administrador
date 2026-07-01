import React, { useState, useEffect } from 'react';
import { AppEvent, Guest, Table, ReminderConfig, WhatsAppLog } from './types';
import { 
  getStoredData, 
  setStoredData, 
  INITIAL_EVENTS, 
  INITIAL_GUESTS, 
  INITIAL_TABLES, 
  INITIAL_REMINDERS, 
  INITIAL_WHATSAPP_LOGS 
} from './mockData';
import SuperAdmin from './components/SuperAdmin';
import ClientDashboard from './components/ClientDashboard';
import PublicSite from './components/PublicSite';
import PorterApp from './components/PorterApp';
import { 
  Layers, 
  Sliders, 
  Eye, 
  Smartphone, 
  Settings, 
  RefreshCw,
  Info
} from 'lucide-react';

export default function App() {
  // Global States loaded from storage or default initial mock sets
  const [events, setEvents] = useState<AppEvent[]>(() => getStoredData('events', INITIAL_EVENTS));
  const [guests, setGuests] = useState<Guest[]>(() => getStoredData('guests', INITIAL_GUESTS));
  const [tables, setTables] = useState<Table[]>(() => getStoredData('tables', INITIAL_TABLES));
  const [reminders, setReminders] = useState<ReminderConfig[]>(() => getStoredData('reminders', INITIAL_REMINDERS));
  const [whatsAppLogs, setWhatsAppLogs] = useState<WhatsAppLog[]>(() => getStoredData('whatsapp_logs', INITIAL_WHATSAPP_LOGS));

  // Navigation / Tenant separation State
  const [selectedEventId, setSelectedEventId] = useState<string>(() => getStoredData('selected_event_id', 'ev-1')); // Default to first event Casamento
  const [currentRole, setCurrentRole] = useState<'superadmin' | 'dashboard' | 'public' | 'porter'>('superadmin');
  const [isUrlLocked, setIsUrlLocked] = useState<boolean>(false);

  // Read custom parameters on mount to allow custom URL isolated views
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const inviteSubdomain = params.get('invite');
    const clientSubdomain = params.get('client');
    const paramEventId = params.get('event');
    const paramRole = params.get('role');

    if (inviteSubdomain) {
      const found = events.find(e => e.subdomain === inviteSubdomain);
      if (found) {
        setSelectedEventId(found.id);
        setCurrentRole('public');
        setIsUrlLocked(true);
      }
    } else if (clientSubdomain) {
      const found = events.find(e => e.subdomain === clientSubdomain);
      if (found) {
        setSelectedEventId(found.id);
        setCurrentRole('dashboard');
        setIsUrlLocked(true);
      }
    } else if (paramEventId) {
      const found = events.find(e => e.id === paramEventId);
      if (found) {
        setSelectedEventId(found.id);
        if (paramRole && ['superadmin', 'dashboard', 'public', 'porter'].includes(paramRole)) {
          setCurrentRole(paramRole as any);
        } else {
          setCurrentRole('public');
        }
        setIsUrlLocked(true);
      }
    }
  }, []); // Run ONLY ON MOUNT to avoid resetting selection when state updates

  // Synchronize active state back to the browser URL (without reloading)
  // This prevents losing the current event or view on browser updates or reload.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const activeEv = events.find(e => e.id === selectedEventId) || events[0];
    
    if (!activeEv) return;

    if (currentRole === 'public') {
      params.set('invite', activeEv.subdomain);
      params.delete('client');
      params.delete('event');
      params.delete('role');
    } else if (currentRole === 'dashboard') {
      params.set('client', activeEv.subdomain);
      params.delete('invite');
      params.delete('event');
      params.delete('role');
    } else {
      params.set('event', selectedEventId);
      params.set('role', currentRole);
      params.delete('invite');
      params.delete('client');
    }

    const newSearch = params.toString();
    const newUrl = `${window.location.pathname}${newSearch ? '?' + newSearch : ''}`;
    
    // Only replace state if the search string is actually different
    if (window.location.search !== `?${newSearch}` && window.location.search !== newSearch) {
      window.history.replaceState(null, '', newUrl);
    }
  }, [selectedEventId, currentRole, events]);

  // Sync to local storage on change
  useEffect(() => {
    setStoredData('events', events);
  }, [events]);

  useEffect(() => {
    setStoredData('guests', guests);
  }, [guests]);

  useEffect(() => {
    setStoredData('tables', tables);
  }, [tables]);

  useEffect(() => {
    setStoredData('reminders', reminders);
  }, [reminders]);

  useEffect(() => {
    setStoredData('whatsapp_logs', whatsAppLogs);
  }, [whatsAppLogs]);

  useEffect(() => {
    setStoredData('selected_event_id', selectedEventId);
  }, [selectedEventId]);

  // Handle Event Creation (Super Admin)
  const handleCreateEvent = (newEventData: Partial<AppEvent>) => {
    const freshId = `ev-${Date.now()}`;
    const fullEvent: AppEvent = {
      id: freshId,
      name: newEventData.name || 'Novo Evento',
      logoUrl: newEventData.logoUrl || '',
      coverUrl: newEventData.coverUrl || '',
      story: newEventData.story || '',
      date: newEventData.date || '',
      time: newEventData.time || '',
      location: newEventData.location || '',
      themeColor: newEventData.themeColor || '#18181b',
      accentColor: '#fafafa',
      fontFamily: newEventData.fontFamily || 'font-sans',
      ownerEmail: newEventData.ownerEmail || 'demo@email.com',
      subdomain: newEventData.subdomain || 'novo-subdomain',
      faqs: newEventData.faqs || [],
      program: newEventData.program || [],
      contact: newEventData.contact || '+351 900 000 000',
      presents: [],
      gallery: [],
      finances: [],
      createdAt: new Date().toISOString()
    };

    // Auto seed reminders for this event
    const seededReminders: ReminderConfig[] = [
      {
        id: `rem-30-${freshId}`,
        eventId: freshId,
        daysBefore: 30,
        title: 'Faltam 30 dias!',
        messageTemplate: 'Olá {NOME_CONVIDADO}! Faltam 30 dias para o nosso grande evento. Confirme os seus dados ou aceda ao convite digital: {LINK_CONVITE}. Obrigado!',
        active: true
      },
      {
        id: `rem-7-${freshId}`,
        eventId: freshId,
        daysBefore: 7,
        title: 'Falta uma semana!',
        messageTemplate: 'Olá {NOME_CONVIDADO}! Falta apenas uma semana. Lembre-se que o seu passe QR Code é: {CODIGO_QR}. Veja o programa completo em: {LINK_CONVITE}.',
        active: true
      }
    ];

    // Seed default tables for the event
    const seededTables: Table[] = [
      { id: `tbl-a-${freshId}`, eventId: freshId, name: 'Mesa Premium', capacity: 10 },
      { id: `tbl-b-${freshId}`, eventId: freshId, name: 'Mesa Geral', capacity: 8 }
    ];

    setEvents(prev => [...prev, fullEvent]);
    setReminders(prev => [...prev, ...seededReminders]);
    setTables(prev => [...prev, ...seededTables]);
    
    // Auto switch to dashboard of the newly created event
    setSelectedEventId(freshId);
    setCurrentRole('dashboard');
  };

  const handleUpdateEvent = (updatedEvent: AppEvent) => {
    setEvents(prev => prev.map(e => e.id === updatedEvent.id ? updatedEvent : e));
  };

  const handleUpdateGuests = (updatedGuests: Guest[]) => {
    setGuests(updatedGuests);
  };

  const handleUpdateTables = (updatedTables: Table[]) => {
    setTables(updatedTables);
  };

  const handleUpdateReminders = (updatedReminders: ReminderConfig[]) => {
    setReminders(updatedReminders);
  };

  const handleAddWhatsAppLog = (log: WhatsAppLog) => {
    setWhatsAppLogs(prev => [...prev, log]);
  };

  const handleResetDatabase = () => {
    if (window.confirm('Tem a certeza de que deseja repor a base de dados de demonstração inicial? Isto irá limpar todas as alterações personalizadas.')) {
      localStorage.removeItem('eventhub_events');
      localStorage.removeItem('eventhub_guests');
      localStorage.removeItem('eventhub_tables');
      localStorage.removeItem('eventhub_reminders');
      localStorage.removeItem('eventhub_whatsapp_logs');
      setEvents(INITIAL_EVENTS);
      setGuests(INITIAL_GUESTS);
      setTables(INITIAL_TABLES);
      setReminders(INITIAL_REMINDERS);
      setWhatsAppLogs(INITIAL_WHATSAPP_LOGS);
      setSelectedEventId('ev-1');
      setCurrentRole('superadmin');
    }
  };

  const activeEvent = events.find(e => e.id === selectedEventId) || events[0];

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans selection:bg-zinc-950 selection:text-white">
      
      {/* Dynamic Dev ecosystem simulator navigator or Locked client banner */}
      {isUrlLocked ? (
        <div className="bg-emerald-950 text-emerald-100 border-b border-emerald-900 px-4 py-2 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs shadow-md shrink-0">
          <div className="flex items-center gap-2 text-center sm:text-left">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span>Acedeu com sucesso via <strong>Link Exclusivo de Evento</strong> (Subdomínio: <span className="font-mono text-emerald-300">{activeEvent?.subdomain}</span>)</span>
          </div>
          <button
            onClick={() => {
              // Clear search params
              window.history.pushState({}, '', window.location.pathname);
              setIsUrlLocked(false);
              setCurrentRole('superadmin');
            }}
            className="px-2.5 py-1 bg-emerald-800 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors cursor-pointer shrink-0 text-[11px]"
          >
            Voltar ao Painel Multi-Evento (Super Admin)
          </button>
        </div>
      ) : (
        <div className="bg-zinc-950 text-white/90 border-b border-zinc-800 px-4 py-2.5 flex flex-col md:flex-row justify-between items-center gap-3 text-xs shadow-md shrink-0">
          
          <div className="flex items-center gap-3">
            <div className="p-1 bg-emerald-500 rounded text-black font-bold text-[10px] tracking-wider uppercase font-mono">
              Ecosystem Simulator
            </div>
            <span className="text-zinc-400">|</span>
            <span className="font-semibold text-white">EventHub Mãe</span>
          </div>

          {/* Navigator controls */}
          <div className="flex flex-wrap justify-center items-center gap-2">
            <button
              onClick={() => setCurrentRole('superadmin')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                currentRole === 'superadmin' 
                  ? 'bg-zinc-800 text-white font-bold' 
                  : 'hover:bg-zinc-900 text-zinc-400 hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              Super Admin
            </button>

            <span className="text-zinc-700">/</span>

            <select
              value={selectedEventId}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                if (currentRole === 'superadmin') {
                  setCurrentRole('dashboard'); // Auto-focus dashboard if they switch event while on admin
                }
              }}
              className="bg-zinc-900 border border-zinc-800 text-xs px-2.5 py-1 rounded text-zinc-300 focus:outline-none cursor-pointer hover:border-zinc-700"
            >
              {events.map(ev => (
                <option key={ev.id} value={ev.id}>{ev.name}</option>
              ))}
            </select>

            <button
              onClick={() => setCurrentRole('dashboard')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                currentRole === 'dashboard' 
                  ? 'bg-zinc-800 text-white font-bold' 
                  : 'hover:bg-zinc-900 text-zinc-400 hover:text-white'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              Painel Host (Privado)
            </button>

            <button
              onClick={() => setCurrentRole('public')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                currentRole === 'public' 
                  ? 'bg-zinc-800 text-white font-bold' 
                  : 'hover:bg-zinc-900 text-zinc-400 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Site Público (Convidado)
            </button>

            <button
              onClick={() => setCurrentRole('porter')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                currentRole === 'porter' 
                  ? 'bg-zinc-800 text-white font-bold' 
                  : 'hover:bg-zinc-900 text-zinc-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Portaria (Check-in)
            </button>
          </div>

          <button
            onClick={handleResetDatabase}
            className="p-1 text-zinc-500 hover:text-white rounded transition-colors flex items-center gap-1 cursor-pointer"
            title="Repor Base de Dados"
          >
            <RefreshCw className="w-3 h-3" />
            <span className="text-[10px]">Repor Dados</span>
          </button>
        </div>
      )}

      {/* Main active portal body */}
      <main className="flex-1 w-full flex flex-col">
        {currentRole === 'superadmin' && (
          <div className="p-6 flex-1 bg-zinc-50">
            <SuperAdmin
              events={events}
              guests={guests}
              onCreateEvent={handleCreateEvent}
              onSelectEvent={(eventId, view) => {
                setSelectedEventId(eventId);
                setCurrentRole(view);
              }}
            />
          </div>
        )}

        {currentRole === 'dashboard' && activeEvent && (
          <div className="p-0 flex-1">
            <ClientDashboard
              event={activeEvent}
              guests={guests}
              tables={tables}
              reminders={reminders}
              whatsAppLogs={whatsAppLogs}
              onUpdateEvent={handleUpdateEvent}
              onUpdateGuests={handleUpdateGuests}
              onUpdateTables={handleUpdateTables}
              onUpdateReminders={handleUpdateReminders}
              onAddWhatsAppLog={handleAddWhatsAppLog}
              onBackToAdmin={() => setCurrentRole('superadmin')}
            />
          </div>
        )}

        {currentRole === 'public' && activeEvent && (
          <div className="p-0 flex-1 bg-white">
            <PublicSite
              event={activeEvent}
              guests={guests}
              onUpdateGuests={handleUpdateGuests}
              onUpdateEvent={handleUpdateEvent}
              onAddWhatsAppLog={handleAddWhatsAppLog}
              onBackToAdmin={() => setCurrentRole('superadmin')}
            />
          </div>
        )}

        {currentRole === 'porter' && activeEvent && (
          <div className="p-0 flex-1 bg-zinc-950">
            <PorterApp
              event={activeEvent}
              guests={guests}
              tables={tables}
              onUpdateGuests={handleUpdateGuests}
              onBackToAdmin={() => setCurrentRole('superadmin')}
            />
          </div>
        )}
      </main>
    </div>
  );
}
