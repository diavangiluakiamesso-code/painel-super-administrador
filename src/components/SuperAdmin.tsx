import React, { useState } from 'react';
import { AppEvent, Guest } from '../types';
import { 
  Calendar, 
  Users, 
  QrCode, 
  Plus, 
  Search, 
  Eye, 
  Settings, 
  MapPin, 
  CheckCircle, 
  ArrowRight, 
  TrendingUp, 
  Briefcase, 
  Smartphone,
  Sliders
} from 'lucide-react';
import { generateId } from '../mockData';

interface SuperAdminProps {
  events: AppEvent[];
  guests: Guest[];
  onCreateEvent: (newEvent: Partial<AppEvent>) => void;
  onSelectEvent: (eventId: string, view: 'dashboard' | 'public' | 'porter') => void;
}

export default function SuperAdmin({ events, guests, onCreateEvent, onSelectEvent }: SuperAdminProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  
  // Form state
  const [name, setName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [themeColor, setThemeColor] = useState('#EC4899');
  const [ownerEmail, setOwnerEmail] = useState('');

  // Calculations
  const totalEvents = events.length;
  const totalGuests = guests.length;
  const totalCheckedIn = guests.filter(g => g.checkedIn).length;
  const checkInRate = totalGuests > 0 ? Math.round((totalCheckedIn / totalGuests) * 100) : 0;

  const filteredEvents = events.filter(e => 
    e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.subdomain.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !subdomain || !date || !time || !location) return;

    onCreateEvent({
      name,
      subdomain: subdomain.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      date,
      time,
      location,
      themeColor,
      ownerEmail: ownerEmail || 'demo.cliente@gmail.com',
      story: 'Bem-vindo ao nosso evento! Esta é a nossa história de amor e celebração. Criámos este espaço para partilhar todos os momentos importantes convosco.',
      logoUrl: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=150&h=150&fit=crop&q=80',
      coverUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=1200&h=600&fit=crop&q=80',
      fontFamily: 'font-sans',
      contact: '+351 900 000 000',
      faqs: [{ question: 'Como faço o check-in?', answer: 'Basta apresentar o seu QR Code recebido no WhatsApp à entrada do evento.' }],
      program: [{ time, title: 'Início', description: 'Receção e boas-vindas aos convidados.' }],
      presents: [],
      gallery: [],
      finances: []
    });

    // Reset Form
    setName('');
    setSubdomain('');
    setDate('');
    setTime('');
    setLocation('');
    setThemeColor('#EC4899');
    setOwnerEmail('');
    setIsCreateOpen(false);
  };

  return (
    <div className="space-y-8 animate-fade-in p-1">
      {/* Header section with minimal branding */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-zinc-100 pb-5">
        <div>
          <h1 className="text-3xl font-sans font-semibold tracking-tight text-zinc-900">
            Painel Super Administrador
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Gira a sua infraestrutura multi-evento isolada logicamente.
          </p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-white font-medium px-4 py-2.5 rounded-lg text-sm transition-all shadow-sm cursor-pointer"
        >
          <Plus className="w-4.5 h-4.5" />
          Criar Novo Evento
        </button>
      </div>

      {/* Analytics bento-grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-zinc-200/80 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider">Eventos Ativos</span>
              <p className="text-3xl font-sans font-bold text-zinc-900">{totalEvents}</p>
            </div>
            <div className="p-2.5 bg-zinc-50 rounded-xl border border-zinc-100">
              <Calendar className="w-5 h-5 text-zinc-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-zinc-500">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
            <span className="text-emerald-500 font-semibold">+100%</span> este mês
          </div>
        </div>

        <div className="bg-white border border-zinc-200/80 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider">Total Convidados</span>
              <p className="text-3xl font-sans font-bold text-zinc-900">{totalGuests}</p>
            </div>
            <div className="p-2.5 bg-zinc-50 rounded-xl border border-zinc-100">
              <Users className="w-5 h-5 text-zinc-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-zinc-500">
            <span>Média de {totalEvents > 0 ? Math.round(totalGuests / totalEvents) : 0} por evento</span>
          </div>
        </div>

        <div className="bg-white border border-zinc-200/80 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider">Taxa Check-in Global</span>
              <p className="text-3xl font-sans font-bold text-zinc-900">{checkInRate}%</p>
            </div>
            <div className="p-2.5 bg-zinc-50 rounded-xl border border-zinc-100">
              <QrCode className="w-5 h-5 text-zinc-600" />
            </div>
          </div>
          {/* Progress bar */}
          <div className="mt-4">
            <div className="w-full bg-zinc-100 h-2 rounded-full overflow-hidden">
              <div 
                className="bg-zinc-900 h-full rounded-full transition-all duration-500" 
                style={{ width: `${checkInRate}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-zinc-400 font-mono mt-1.5">
              <span>{totalCheckedIn} Presentes</span>
              <span>{totalGuests - totalCheckedIn} Faltam</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Events table/grid */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
          <h2 className="text-lg font-sans font-medium text-zinc-950">
            Base de Eventos Independentes ({filteredEvents.length})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="Pesquisar por nome ou link..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-950/20 focus:border-zinc-950"
            />
          </div>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="text-center py-12 bg-zinc-50 border border-dashed border-zinc-200 rounded-2xl">
            <p className="text-sm text-zinc-500">Nenhum evento encontrado com os termos pesquisados.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {filteredEvents.map((event) => {
              const eventGuests = guests.filter(g => g.eventId === event.id);
              const confirmedCount = eventGuests.filter(g => g.status === 'confirmado').length;
              const checkedInCount = eventGuests.filter(g => g.checkedIn).length;

              return (
                <div 
                  key={event.id}
                  className="bg-white border border-zinc-200/90 rounded-2xl shadow-sm overflow-hidden flex flex-col justify-between hover:border-zinc-300 transition-all group"
                >
                  <div className="p-6 space-y-4">
                    {/* Event summary header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img 
                          src={event.logoUrl} 
                          alt={event.name} 
                          className="w-12 h-12 rounded-xl object-cover border border-zinc-100"
                        />
                        <div>
                          <h3 className="font-sans font-semibold text-zinc-900 group-hover:text-zinc-950 transition-colors">
                            {event.name}
                          </h3>
                          <span className="text-xs font-mono text-zinc-400 flex items-center gap-1 mt-0.5">
                            <span 
                              className="w-2.5 h-2.5 rounded-full inline-block" 
                              style={{ backgroundColor: event.themeColor }}
                            />
                            {event.subdomain}.empresa.com
                          </span>
                        </div>
                      </div>
                      
                      <span className="px-2.5 py-1 bg-zinc-50 border border-zinc-100 text-zinc-600 rounded-full text-xs font-medium">
                        Ativo
                      </span>
                    </div>

                    {/* Meta info details */}
                    <div className="grid grid-cols-2 gap-4 bg-zinc-50 p-3 rounded-xl border border-zinc-100 text-xs text-zinc-600 font-sans">
                      <div className="space-y-0.5">
                        <span className="text-[10px] text-zinc-400 uppercase tracking-wider block font-mono">Data do Evento</span>
                        <p className="font-medium text-zinc-800">
                          {new Date(event.date).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </p>
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-[10px] text-zinc-400 uppercase tracking-wider block font-mono">Local</span>
                        <p className="font-medium text-zinc-800 truncate" title={event.location}>
                          {event.location}
                        </p>
                      </div>
                    </div>

                    {/* Specific event stats */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-zinc-50/50 p-2.5 rounded-lg border border-zinc-100/60">
                        <span className="text-[10px] text-zinc-400 block font-mono">Convidados</span>
                        <span className="text-sm font-semibold text-zinc-800">{eventGuests.length}</span>
                      </div>
                      <div className="bg-zinc-50/50 p-2.5 rounded-lg border border-zinc-100/60">
                        <span className="text-[10px] text-zinc-400 block font-mono">Confirmados</span>
                        <span className="text-sm font-semibold text-emerald-600">{confirmedCount}</span>
                      </div>
                      <div className="bg-zinc-50/50 p-2.5 rounded-lg border border-zinc-100/60">
                        <span className="text-[10px] text-zinc-400 block font-mono">Check-ins</span>
                        <span className="text-sm font-semibold text-zinc-800">
                          {checkedInCount} <span className="text-zinc-400 text-xs font-normal">({eventGuests.length > 0 ? Math.round((checkedInCount / eventGuests.length) * 100) : 0}%)</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Operational navigation links to cross scopes */}
                  <div className="bg-zinc-50 border-t border-zinc-100 p-4 grid grid-cols-3 gap-2">
                    <button
                      onClick={() => onSelectEvent(event.id, 'dashboard')}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-zinc-800 hover:text-zinc-950 hover:bg-zinc-100 rounded-lg transition-all cursor-pointer"
                    >
                      <Sliders className="w-3.5 h-3.5 text-zinc-500" />
                      Painel Host
                    </button>
                    <button
                      onClick={() => onSelectEvent(event.id, 'public')}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-zinc-800 hover:text-zinc-950 hover:bg-zinc-100 rounded-lg transition-all cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-zinc-500" />
                      Site Público
                    </button>
                    <button
                      onClick={() => onSelectEvent(event.id, 'porter')}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-zinc-800 hover:text-zinc-950 hover:bg-zinc-100 rounded-lg transition-all cursor-pointer"
                    >
                      <Smartphone className="w-3.5 h-3.5 text-zinc-500" />
                      Porteiro App
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modern Dialog/Modal for Event Creation */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-zinc-100 shadow-xl max-w-lg w-full overflow-hidden animate-scale-up">
            <div className="p-6 border-b border-zinc-100">
              <h3 className="text-lg font-sans font-semibold text-zinc-950">
                Criar Novo Evento Independente
              </h3>
              <p className="text-xs text-zinc-500 mt-1">
                Defina os parâmetros iniciais. A base de dados e QR Codes serão gerados isoladamente.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-600">Nome do Evento</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Casamento João & Ana"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    // Slugify to help fill subdomain
                    setSubdomain(e.target.value.toLowerCase()
                      .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // remove accents
                      .replace(/[^a-z0-9\s-]/g, '')
                      .replace(/\s+/g, '-'));
                  }}
                  className="w-full px-3 py-2 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-950/10 focus:border-zinc-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-600">Subdomínio Exclusivo</label>
                  <div className="flex items-center">
                    <input
                      type="text"
                      required
                      placeholder="joao-e-ana"
                      value={subdomain}
                      onChange={(e) => setSubdomain(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-zinc-50 border border-zinc-200 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-zinc-950/10 focus:border-zinc-950"
                    />
                    <span className="bg-zinc-100 text-[10px] font-mono border border-l-0 border-zinc-200 px-2 py-2.5 rounded-r-lg text-zinc-500">
                      .empresa
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-600">Cor do Tema</label>
                  <div className="flex gap-2 items-center">
                    <input
                      type="color"
                      value={themeColor}
                      onChange={(e) => setThemeColor(e.target.value)}
                      className="w-10 h-9 p-0.5 rounded-lg border border-zinc-200 cursor-pointer"
                    />
                    <span className="text-xs font-mono text-zinc-600">{themeColor}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-600">Data</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-950/10 focus:border-zinc-950"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-600">Hora</label>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-950/10 focus:border-zinc-950"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-600">Localização</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Quinta da Lapinha, Sintra"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-950/10 focus:border-zinc-950"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-600">E-mail do Cliente (Dono)</label>
                <input
                  type="email"
                  placeholder="Ex: cliente@email.com"
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-950/10 focus:border-zinc-950"
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 border border-zinc-200 text-zinc-700 hover:bg-zinc-50 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-lg transition-all shadow-sm cursor-pointer"
                >
                  Confirmar e Criar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
