import React, { useState, useEffect } from 'react';
import { AppEvent, Guest, PresentItem, GalleryItem } from '../types';
import { 
  Calendar, 
  MapPin, 
  Clock, 
  Gift, 
  Info, 
  Volume2, 
  VolumeX, 
  Heart, 
  Camera, 
  HelpCircle, 
  Share2,
  CheckCircle,
  Check,
  QrCode,
  Sparkles,
  ChevronDown,
  UserCheck,
  Upload,
  MessageSquare,
  Send,
  X,
  Maximize2
} from 'lucide-react';
import { generateId, generateQRCodeValue, compressImage } from '../mockData';

interface PublicSiteProps {
  event: AppEvent;
  guests: Guest[];
  onUpdateGuests: (updatedGuests: Guest[]) => void;
  onUpdateEvent: (updatedEvent: AppEvent) => void;
  onAddWhatsAppLog: (log: any) => void;
  onBackToAdmin: () => void;
}

export default function PublicSite({
  event,
  guests,
  onUpdateGuests,
  onUpdateEvent,
  onAddWhatsAppLog,
  onBackToAdmin
}: PublicSiteProps) {
  // Theme & Font details
  const fontClass = event.fontFamily || 'font-sans';
  const primaryBg = event.themeColor;

  // Sound Track State
  const [isPlaying, setIsPlaying] = useState(false);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (event.musicUrl) {
      const aud = new Audio(event.musicUrl);
      aud.loop = true;
      setAudio(aud);
      return () => {
        aud.pause();
      };
    }
  }, [event.musicUrl]);

  const toggleMusic = () => {
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(err => console.log('Audio playback blocked by browser policies', err));
    }
    setIsPlaying(!isPlaying);
  };

  // Countdown timer calculation
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = +new Date(`${event.date}T${event.time}`) - +new Date();
      let timeLeftValues = { days: 0, hours: 0, minutes: 0, seconds: 0 };

      if (difference > 0) {
        timeLeftValues = {
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        };
      }
      setTimeLeft(timeLeftValues);
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 1000);
    return () => clearInterval(interval);
  }, [event.date, event.time]);

  // RSVP Form States
  const [rsvpStep, setRsvpStep] = useState<'search' | 'form' | 'success'>('search');
  const [searchName, setSearchName] = useState('');
  const [searchResults, setSearchResults] = useState<Guest[]>([]);
  const [selectedGuest, setSelectedGuest] = useState<Guest | null>(null);
  
  // Custom RSVP Form Fields
  const [rsvpForm, setRsvpForm] = useState({
    name: '',
    phone: '',
    email: '',
    companionsCount: 0,
    notes: '',
    status: 'confirmado' as 'confirmado' | 'recusado'
  });

  const [confirmedQRCode, setConfirmedQRCode] = useState<string | null>(null);
  const [assignedTable, setAssignedTable] = useState<string | null>(null);

  // Wishes / Guestbook states
  const [wishName, setWishName] = useState('');
  const [wishMessage, setWishMessage] = useState('');
  const [wishToast, setWishToast] = useState<string | null>(null);
  
  // Lightbox visualizer state
  const [selectedLightboxItem, setSelectedLightboxItem] = useState<GalleryItem | null>(null);

  const handleSendWish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishName.trim() || !wishMessage.trim()) return;

    const newWish = {
      id: generateId('w') + '-' + Math.floor(Math.random() * 1000),
      name: wishName,
      message: wishMessage,
      createdAt: new Date().toISOString()
    };

    onUpdateEvent({
      ...event,
      wishes: [...(event.wishes || []), newWish]
    });

    setWishName('');
    setWishMessage('');
    setWishToast('✓ Felicitação enviada com sucesso ao mural!');
    setTimeout(() => {
      setWishToast(null);
    }, 4000);
  };

  const handleSearchGuests = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchName) return;

    const matched = guests.filter(g => 
      g.eventId === event.id && 
      g.name.toLowerCase().includes(searchName.toLowerCase())
    );

    setSearchResults(matched);
    if (matched.length === 0) {
      // Allow them to type custom registration if not pre-registered
      setRsvpForm({ ...rsvpForm, name: searchName });
      setRsvpStep('form');
    }
  };

  const handleSelectPreRegistered = (gst: Guest) => {
    setSelectedGuest(gst);
    setRsvpForm({
      name: gst.name,
      phone: gst.phone,
      email: gst.email,
      companionsCount: gst.companionsCount,
      notes: gst.notes || '',
      status: 'confirmado'
    });
    setRsvpStep('form');
  };

  const handleRegisterRSVP = (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedGuest) {
      // Update existing pre-registered guest
      const updated = guests.map(g => {
        if (g.id === selectedGuest.id) {
          return {
            ...g,
            phone: rsvpForm.phone,
            email: rsvpForm.email,
            companionsCount: Number(rsvpForm.companionsCount),
            status: rsvpForm.status,
            notes: rsvpForm.notes
          };
        }
        return g;
      });
      onUpdateGuests(updated);
      setConfirmedQRCode(selectedGuest.qrCode);
      setAssignedTable(selectedGuest.tableId);
    } else {
      // Create a brand new dynamic guest
      const newQr = generateQRCodeValue();
      const guestObj: Guest = {
        id: generateId('gst'),
        eventId: event.id,
        name: rsvpForm.name,
        phone: rsvpForm.phone || '+351 900 000 000',
        email: rsvpForm.email || 'convidado@email.com',
        group: 'Inscrito Online',
        tableId: null, // assigned later by admin
        companionsCount: Number(rsvpForm.companionsCount),
        status: rsvpForm.status,
        qrCode: newQr,
        checkedIn: false,
        checkedInAt: null,
        checkedOut: false,
        checkedOutAt: null,
        notes: rsvpForm.notes
      };

      onUpdateGuests([...guests, guestObj]);
      setConfirmedQRCode(newQr);
      setAssignedTable(null);

      // Auto Send WhatsApp Simulation log
      const whatsMessage = `Olá ${guestObj.name}! A tua presença foi confirmada de forma online para o evento ${event.name}. Segue o teu QR Code: ${guestObj.qrCode}. Local: ${event.location}. Mostra este código à entrada.`;
      
      onAddWhatsAppLog({
        id: generateId('wl'),
        eventId: event.id,
        guestId: guestObj.id,
        guestName: guestObj.name,
        phone: guestObj.phone,
        message: whatsMessage,
        status: 'enviado',
        type: 'confirmacao',
        timestamp: new Date().toISOString()
      });
    }

    setRsvpStep('success');
  };

  // Gift simulator States
  const [selectedGift, setSelectedGift] = useState<PresentItem | null>(null);
  const [giftBuyerName, setGiftBuyerName] = useState('');
  const [giftPurchased, setGiftPurchased] = useState(false);

  const handleBuyGift = (item: PresentItem) => {
    setSelectedGift(item);
    setGiftBuyerName('');
    setGiftPurchased(false);
  };

  const handleConfirmGiftPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGift || !giftBuyerName) return;

    const updatedPresents = event.presents.map(p => {
      if (p.id === selectedGift.id) {
        return {
          ...p,
          boughtBy: giftBuyerName,
          received: true
        };
      }
      return p;
    });

    onUpdateEvent({
      ...event,
      presents: updatedPresents
    });

    setGiftPurchased(true);
  };

  // Photo & Video Uploader simulation states
  const [uploadedUrl, setUploadedUrl] = useState('');
  const [uploadedAuthor, setUploadedAuthor] = useState('');
  const [uploadedType, setUploadedType] = useState<'image' | 'video'>('image');
  const [uploadedCaption, setUploadedCaption] = useState('');
  const [galleryToast, setGalleryToast] = useState<string | null>(null);

  const PRESET_MOCK_PHOTOS = [
    'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1519225495810-7517c3198a7a?w=600&fit=crop&q=80',
    'https://images.unsplash.com/photo-1513151233558-d860c5398176?w=600&fit=crop&q=80'
  ];

  const PRESET_MOCK_VIDEOS = [
    'https://www.w3schools.com/html/mov_bbb.mp4',
    'https://www.w3schools.com/html/movie.mp4'
  ];

  const handleUploadPhotoSimulation = (presetUrl?: string) => {
    const authorName = uploadedAuthor || 'Convidado';
    const isVideo = uploadedType === 'video';
    
    // Choose file url: custom link or random preset based on type selected
    let finalUrl = presetUrl || uploadedUrl;
    if (!finalUrl) {
      if (isVideo) {
        finalUrl = PRESET_MOCK_VIDEOS[Math.floor(Math.random() * PRESET_MOCK_VIDEOS.length)];
      } else {
        finalUrl = PRESET_MOCK_PHOTOS[Math.floor(Math.random() * PRESET_MOCK_PHOTOS.length)];
      }
    }

    const item: GalleryItem = {
      id: generateId('g'),
      url: finalUrl,
      type: uploadedType,
      caption: uploadedCaption,
      author: authorName,
      createdAt: new Date().toISOString()
    };

    onUpdateEvent({
      ...event,
      gallery: [...(event.gallery || []), item]
    });

    setUploadedUrl('');
    setUploadedAuthor('');
    setUploadedCaption('');
    
    setGalleryToast(`✓ ${isVideo ? 'Vídeo enviado' : 'Foto enviada'} com sucesso para a galeria do evento!`);
    setTimeout(() => {
      setGalleryToast(null);
    }, 4000);
  };

  const handleMultipleFilesPublic = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const loadedItems: GalleryItem[] = [];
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
            author: uploadedAuthor || 'Convidado',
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
            setGalleryToast(`✓ ${files.length} mídias enviadas e otimizadas com sucesso para a galeria!`);
            setTimeout(() => {
              setGalleryToast(null);
            }, 4000);
          }
        });
    });
  };

  // FAQ Expanded States
  const [expandedFaqIndex, setExpandedFaqIndex] = useState<number | null>(null);

  return (
    <div className={`min-h-screen bg-white text-zinc-800 ${fontClass} antialiased pb-16`}>
      
      {/* Floating soundtrack controller & Switch back banner */}
      <div className="sticky top-0 z-40 bg-zinc-900/90 backdrop-blur text-white px-4 py-3 flex justify-between items-center border-b border-zinc-800 shadow-sm">
        <div className="flex items-center gap-2">
          <Heart className="w-4 h-4 text-rose-500 fill-rose-500 animate-pulse" />
          <span className="text-xs font-semibold uppercase tracking-wider">Convite Exclusivo</span>
        </div>

        <div className="flex gap-2">
          {event.musicUrl && (
            <button
              onClick={toggleMusic}
              className="p-1.5 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-medium"
            >
              {isPlaying ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              {isPlaying ? 'Silenciar Música' : 'Tocar Trilha'}
            </button>
          )}

          <button
            onClick={onBackToAdmin}
            className="px-3 py-1 bg-white text-zinc-950 hover:bg-zinc-100 text-xs font-bold rounded-lg transition-all cursor-pointer"
          >
            Sair do Convite
          </button>
        </div>
      </div>

      {/* Main cover banner with Countdown Overlay */}
      <div className="relative h-[540px] md:h-[640px] w-full bg-zinc-950 flex items-center justify-center text-center overflow-hidden">
        <img 
          src={event.coverUrl} 
          alt={event.name} 
          className="absolute inset-0 w-full h-full object-cover object-[center_25%] opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-zinc-950/40" />

        {/* Floating typography title */}
        <div className="relative z-10 px-4 max-w-3xl space-y-4 text-white animate-fade-in">
          <img src={event.logoUrl} className="w-[100mm] h-[80mm] max-w-full rounded-2xl mx-auto object-cover border-4 border-white/95 ring-4 ring-rose-500/10 shadow-2xl transition-all duration-300 hover:scale-105" />
          
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight drop-shadow-md">
            {event.name}
          </h1>
          
          <p className="text-sm md:text-base text-zinc-200 tracking-wide font-medium font-mono uppercase">
            {new Date(event.date).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>

          <p className="text-xs md:text-sm text-zinc-300 flex items-center justify-center gap-1.5 font-sans">
            <MapPin className="w-4.5 h-4.5 text-rose-500" />
            {event.location}
          </p>

          {/* Countdown timer components */}
          <div className="pt-6 grid grid-cols-4 gap-3 max-w-sm mx-auto text-zinc-100 font-mono">
            {[
              { label: 'Dias', value: timeLeft.days },
              { label: 'Horas', value: timeLeft.hours },
              { label: 'Mins', value: timeLeft.minutes },
              { label: 'Segs', value: timeLeft.seconds },
            ].map((unit, idx) => (
              <div key={idx} className="bg-black/60 backdrop-blur-sm p-2 rounded-xl border border-white/10 flex flex-col items-center">
                <span className="text-lg md:text-2xl font-bold">{String(unit.value).padStart(2, '0')}</span>
                <span className="text-[9px] uppercase tracking-wider text-zinc-400 font-sans">{unit.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-12 space-y-16">
        
        {/* Story details */}
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex p-2 bg-rose-50 rounded-full text-rose-500">
            <Heart className="w-5 h-5 fill-rose-500" />
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">A Nossa História</h2>
          <p className="text-zinc-600 text-sm md:text-base leading-relaxed whitespace-pre-line italic">
            "{event.story}"
          </p>

          {/* Presentation video player if configured */}
          {event.videoUrl && (
            <div className="mt-8 rounded-2xl overflow-hidden shadow-lg border border-zinc-100 bg-zinc-950">
              <video 
                src={event.videoUrl} 
                controls 
                poster={event.coverUrl}
                className="w-full max-h-[360px] object-cover"
              />
            </div>
          )}
        </div>

        {/* Operational Grid Cards (maps, dress code, contact, hashtag) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-zinc-50 border border-zinc-100 p-6 rounded-2xl text-center space-y-3">
            <Clock className="w-6 h-6 mx-auto text-rose-500" />
            <h3 className="font-semibold text-sm text-zinc-900">Horário Principal</h3>
            <p className="text-xs text-zinc-600 font-mono">{event.time} Horas</p>
            <p className="text-[10px] text-zinc-400 leading-none">Aconselha-se chegada 15m antes</p>
          </div>

          <div className="bg-zinc-50 border border-zinc-100 p-6 rounded-2xl text-center space-y-3">
            <Info className="w-6 h-6 mx-auto text-rose-500" />
            <h3 className="font-semibold text-sm text-zinc-900">Código de Vestuário</h3>
            <p className="text-xs text-zinc-600 font-medium">{event.dressCode || 'Formal elegante'}</p>
            <p className="text-[10px] text-zinc-400 font-mono uppercase">{event.hashtag || '#Celebração'}</p>
          </div>

          <div className="bg-zinc-50 border border-zinc-100 p-6 rounded-2xl text-center space-y-3">
            <MapPin className="w-6 h-6 mx-auto text-rose-500" />
            <h3 className="font-semibold text-sm text-zinc-900">Como Chegar</h3>
            <p className="text-xs text-zinc-600 truncate">{event.location}</p>
            <a 
              href={event.mapsUrl || `https://maps.google.com/?q=${encodeURIComponent(event.location)}`}
              target="_blank" 
              rel="noreferrer"
              className="inline-block px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white text-[10px] font-bold rounded-lg transition-all"
            >
              Abrir GPS do Telemóvel
            </a>
          </div>
        </div>

        {/* 1. INTERACTIVE RSVP FORM */}
        <div className="bg-white border-2 rounded-3xl shadow-md p-6 md:p-10 space-y-6" style={{ borderColor: primaryBg }}>
          <div className="text-center space-y-1">
            <UserCheck className="w-8 h-8 mx-auto text-zinc-900" />
            <h3 className="text-xl md:text-2xl font-bold text-zinc-900">Confirmação de Presença (RSVP)</h3>
            <p className="text-xs text-zinc-500">Por favor, confirme a sua presença até dia {new Date(event.date).toLocaleDateString('pt-PT')}</p>
          </div>

          {/* RSVP STEP 1: Name search */}
          {rsvpStep === 'search' && (
            <form onSubmit={handleSearchGuests} className="max-w-md mx-auto space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700">Digite o seu Nome Completo</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Ex: Maria Alice Silva"
                    value={searchName}
                    onChange={e => setSearchName(e.target.value)}
                    className="flex-1 px-3 py-2.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-zinc-900 text-white hover:bg-zinc-800 text-xs font-bold rounded-lg cursor-pointer"
                  >
                    Procurar
                  </button>
                </div>
              </div>

              {searchResults.length > 0 && (
                <div className="bg-zinc-50 border border-zinc-100 rounded-xl p-3.5 space-y-2">
                  <p className="text-[10px] uppercase font-mono text-zinc-400">Encontrámos o seu registo convite:</p>
                  {searchResults.map(gst => (
                    <button
                      key={gst.id}
                      type="button"
                      onClick={() => handleSelectPreRegistered(gst)}
                      className="w-full text-left p-2.5 bg-white border border-zinc-250 hover:border-zinc-950 rounded-lg text-xs font-semibold flex justify-between items-center transition-all cursor-pointer"
                    >
                      <span>{gst.name}</span>
                      <span className="text-[10px] font-mono font-normal text-zinc-400">Grupo: {gst.group}</span>
                    </button>
                  ))}
                </div>
              )}
            </form>
          )}

          {/* RSVP STEP 2: Custom details submission */}
          {rsvpStep === 'form' && (
            <form onSubmit={handleRegisterRSVP} className="max-w-md mx-auto space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700">Nome</label>
                <input
                  type="text"
                  required
                  value={rsvpForm.name}
                  onChange={e => setRsvpForm({ ...rsvpForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700">Telemóvel (WhatsApp)</label>
                  <input
                    type="text"
                    required
                    placeholder="+351 900..."
                    value={rsvpForm.phone}
                    onChange={e => setRsvpForm({ ...rsvpForm, phone: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700">Nº de Acompanhantes</label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={rsvpForm.companionsCount}
                    onChange={e => setRsvpForm({ ...rsvpForm, companionsCount: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700">E-mail</label>
                <input
                  type="email"
                  value={rsvpForm.email}
                  onChange={e => setRsvpForm({ ...rsvpForm, email: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700">Notas/Restrições Alimentares</label>
                <textarea
                  rows={2}
                  placeholder="Intolerâncias alimentares, vegetarianismo, alergias..."
                  value={rsvpForm.notes}
                  onChange={e => setRsvpForm({ ...rsvpForm, notes: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none"
                />
              </div>

              <div className="flex gap-4 pt-2">
                <label className="flex items-center gap-2 text-xs font-medium text-zinc-800 cursor-pointer">
                  <input
                    type="radio"
                    name="rsvpStatus"
                    checked={rsvpForm.status === 'confirmado'}
                    onChange={() => setRsvpForm({ ...rsvpForm, status: 'confirmado' })}
                    className="w-4 h-4 accent-zinc-900"
                  />
                  ✓ Confirmar Presença
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-zinc-800 cursor-pointer">
                  <input
                    type="radio"
                    name="rsvpStatus"
                    checked={rsvpForm.status === 'recusado'}
                    onChange={() => setRsvpForm({ ...rsvpForm, status: 'recusado' })}
                    className="w-4 h-4 accent-zinc-900"
                  />
                  ❌ Recusar com carinho
                </label>
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setRsvpStep('search')}
                  className="px-4 py-2 border border-zinc-200 text-zinc-700 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 text-white text-xs font-bold rounded-lg cursor-pointer transition-all"
                  style={{ backgroundColor: primaryBg }}
                >
                  Submeter Confirmação
                </button>
              </div>
            </form>
          )}

          {/* RSVP STEP 3: SUCCESS AND QR CARD POPUP */}
          {rsvpStep === 'success' && (
            <div className="max-w-md mx-auto text-center space-y-6 bg-zinc-50 p-6 md:p-8 rounded-2xl border border-zinc-100 shadow-inner">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-full inline-block">
                <CheckCircle className="w-8 h-8" />
              </div>

              <div className="space-y-1">
                <h4 className="font-bold text-lg text-zinc-900">Inscrição Efetuada com Sucesso!</h4>
                <p className="text-xs text-zinc-500">A sua presença foi confirmada de forma segura na nossa base de dados.</p>
              </div>

              {/* Unique Printable Entry Pass / QR Card */}
              <div className="bg-white border-2 border-dashed border-zinc-200 p-5 rounded-2xl shadow-md max-w-xs mx-auto text-center space-y-4 font-sans">
                <div className="border-b border-zinc-100 pb-2">
                  <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">Entry Pass - QR Code</span>
                  <p className="font-bold text-xs text-zinc-800 truncate">{rsvpForm.name}</p>
                </div>

                {/* Simulated QR Code drawing using pure React representation */}
                <div className="bg-zinc-100 p-3 rounded-xl inline-block border border-zinc-150">
                  <QrCode className="w-28 h-28 text-zinc-900 mx-auto" />
                </div>

                <div className="bg-zinc-50 py-2 rounded-lg space-y-0.5 text-xs text-zinc-600 font-sans">
                  <p className="font-semibold text-zinc-800">CÓDIGO: {confirmedQRCode}</p>
                  <p className="text-[10px] text-zinc-400 uppercase tracking-wider">Mesa Atribuída: {assignedTable || 'Aguardar alocação'}</p>
                  <p className="text-[10px] text-zinc-400">Total Convidados: {1 + Number(rsvpForm.companionsCount)} Pessoas</p>
                </div>

                <p className="text-[9px] text-zinc-400 leading-normal">
                  Mostre este código na portaria à entrada do evento. Não partilhe com terceiros.
                </p>
              </div>

              <button
                onClick={() => {
                  setSearchName('');
                  setRsvpStep('search');
                }}
                className="text-xs text-zinc-600 hover:text-zinc-900 hover:underline font-semibold cursor-pointer block mx-auto"
              >
                Voltar à página inicial do convite
              </button>
            </div>
          )}
        </div>

        {/* 2. PROGRAM TIMELINE */}
        <div className="space-y-6">
          <div className="text-center space-y-1">
            <Calendar className="w-8 h-8 mx-auto text-zinc-950" />
            <h3 className="text-xl md:text-2xl font-bold text-zinc-900">Cronograma do Evento</h3>
            <p className="text-xs text-zinc-500">Acompanhe todos os momentos programados para o grande dia.</p>
          </div>

          <div className="relative border-l-2 border-zinc-150 pl-5 ml-4 md:ml-20 space-y-8 py-4">
            {event.program && event.program.map((item, idx) => (
              <div key={idx} className="relative">
                {/* Floating circle dot */}
                <span className="absolute -left-[29px] top-1.5 w-4 h-4 bg-zinc-900 border-2 border-white rounded-full flex items-center justify-center shadow-sm" />

                <div className="space-y-1 bg-zinc-50 p-4 rounded-2xl border border-zinc-100">
                  <span className="text-xs font-mono font-bold text-zinc-500 block">{item.time}</span>
                  <h4 className="font-bold text-sm text-zinc-900">{item.title}</h4>
                  <p className="text-xs text-zinc-600">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. GIFT REGISTRY ACCORDION GRID */}
        {event.presents && event.presents.length > 0 && (
          <div className="space-y-6">
            <div className="text-center space-y-1">
              <Gift className="w-8 h-8 mx-auto text-zinc-950" />
              <h3 className="text-xl md:text-2xl font-bold text-zinc-900">Lista de Presentes</h3>
              <p className="text-xs text-zinc-500">Deseja mimar os anfitriões? Selecione uma cota ou presente para contribuir.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {event.presents.map(item => (
                <div key={item.id} className="bg-zinc-50 border border-zinc-100 p-5 rounded-2xl shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between h-44">
                  <div className="space-y-1.5">
                    <p className="font-bold text-xs text-zinc-900 truncate" title={item.name}>{item.name}</p>
                    <span className="text-sm font-bold font-mono text-zinc-800">{item.price} €</span>
                  </div>

                  {item.boughtBy ? (
                    <span className="w-full text-center bg-zinc-100 text-zinc-400 py-2 rounded-lg text-[9px] font-bold uppercase block tracking-wider font-mono">
                      ✓ Já Oferecido
                    </span>
                  ) : (
                    <button
                      onClick={() => handleBuyGift(item)}
                      className="w-full text-center text-white py-2 rounded-lg text-xs font-bold shadow-sm transition-colors cursor-pointer block hover:opacity-90"
                      style={{ backgroundColor: primaryBg }}
                    >
                      Contribuir / Oferecer
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* GIFT SIMULATOR WORKSPACE MODAL */}
        {selectedGift && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-zinc-100 shadow-xl max-w-sm w-full p-6 space-y-4 animate-scale-up">
              <h3 className="text-sm font-bold text-zinc-950">Oferecer: {selectedGift.name}</h3>
              
              {!giftPurchased ? (
                <form onSubmit={handleConfirmGiftPurchase} className="space-y-3">
                  <p className="text-xs text-zinc-500">
                    O valor de <span className="font-bold font-mono text-zinc-900">{selectedGift.price} €</span> poderá ser transferido por IBAN ou MB Way de forma simulada.
                  </p>

                  <div className="bg-zinc-50 p-3 rounded-lg border border-zinc-150 text-[10px] font-mono text-zinc-600 space-y-1">
                    <p className="font-bold text-zinc-800">DADOS DE TRANSFERÊNCIA (SIMULADO)</p>
                    <p>IBAN: PT50 0033 0000 1234 5678 9012 3</p>
                    <p>MB Way: 912 345 678</p>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-600">O seu Nome (Assinatura do cartão)</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Carlos Costa"
                      value={giftBuyerName}
                      onChange={e => setGiftBuyerName(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg"
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedGift(null)}
                      className="px-3 py-1.5 border border-zinc-200 text-zinc-700 text-xs rounded-lg cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-1.5 text-white text-xs font-bold rounded-lg cursor-pointer"
                      style={{ backgroundColor: primaryBg }}
                    >
                      Marcar como Transferido
                    </button>
                  </div>
                </form>
              ) : (
                <div className="text-center space-y-3 py-4">
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-full inline-block">
                    <Check className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-xs text-zinc-900">Obrigado pela sua generosidade!</h4>
                  <p className="text-xs text-zinc-500">O seu presente foi marcado e notificado ao anfitrião no painel de controlo.</p>
                  <button
                    onClick={() => setSelectedGift(null)}
                    className="mt-2 text-xs bg-zinc-900 text-white px-4 py-1.5 rounded-lg cursor-pointer"
                  >
                    Fechar
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3.5 MURAL DE FELICITAÇÕES / MENSAGENS COM SMS */}
        <div className="space-y-6">
          <div className="text-center space-y-1">
            <MessageSquare className="w-8 h-8 mx-auto text-zinc-950 animate-pulse" />
            <h3 className="text-xl md:text-2xl font-bold text-zinc-900 font-serif">Mural de Felicitações</h3>
            <p className="text-xs text-zinc-500">
              Deixe uma mensagem carinhosa ou de parabéns para os anfitriões e eternize os seus votos no nosso mural interativo!
            </p>
          </div>

          {/* Toast Notification */}
          {wishToast && (
            <div className="max-w-md mx-auto bg-emerald-600 border border-emerald-500 text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center justify-between gap-2 animate-fade-in">
              <span className="text-xs font-semibold font-sans">{wishToast}</span>
              <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-bold font-mono">OK</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Form Column */}
            <div className="lg:col-span-4 bg-zinc-50 border border-zinc-150 p-6 rounded-3xl space-y-4">
              <h4 className="text-xs font-bold text-zinc-800 uppercase tracking-wider font-mono">Enviar Felicitações</h4>
              
              <form onSubmit={handleSendWish} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-600 block uppercase tracking-wide">O seu Nome</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Tio João e Família"
                    value={wishName}
                    onChange={e => setWishName(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-zinc-200 rounded-xl focus:outline-zinc-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-600 block uppercase tracking-wide">A sua Mensagem</label>
                  <textarea
                    rows={4}
                    required
                    maxLength={300}
                    placeholder="Escreva aqui votos de felicidade, saúde e amor para os anfitriões..."
                    value={wishMessage}
                    onChange={e => setWishMessage(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-zinc-200 rounded-xl focus:outline-zinc-400"
                  />
                  <div className="flex justify-between items-center text-[9px] text-zinc-400">
                    <span>Votos de Felicitações</span>
                    <span>{wishMessage.length}/300 carateres</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 text-white text-xs font-bold rounded-xl shadow cursor-pointer transition-all hover:opacity-90 flex items-center justify-center gap-1.5"
                  style={{ backgroundColor: primaryBg || '#18181b' }}
                >
                  <Send className="w-3.5 h-3.5" />
                  Publicar no Mural
                </button>
              </form>
            </div>

            {/* Wishes Grid Column */}
            <div className="lg:col-span-8 space-y-4">
              <div className="flex justify-between items-center border-b border-zinc-100 pb-2">
                <span className="text-xs font-bold text-zinc-800 uppercase tracking-wider font-mono">
                  Mensagens Recebidas ({event.wishes?.length || 0})
                </span>
              </div>

              {event.wishes && event.wishes.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[380px] overflow-y-auto pr-1">
                  {event.wishes.map((w, idx) => (
                    <div 
                      key={w.id || idx} 
                      className="bg-white border border-zinc-100 p-4 rounded-2xl shadow-xs relative group flex flex-col justify-between space-y-3 hover:shadow transition-all border-l-4"
                      style={{ borderLeftColor: primaryBg || '#18181b' }}
                    >
                      <p className="text-xs text-zinc-700 italic leading-relaxed font-sans">
                        "{w.message}"
                      </p>
                      
                      <div className="flex justify-between items-end border-t border-zinc-50 pt-2.5">
                        <div>
                          <span className="text-[11px] font-bold text-zinc-900 block">{w.name}</span>
                          <span className="text-[9px] text-zinc-400 font-mono">
                            {w.createdAt ? new Date(w.createdAt).toLocaleDateString('pt-PT') : 'Recentemente'}
                          </span>
                        </div>
                        <span className="p-1.5 bg-zinc-50 rounded-lg text-zinc-400">
                          <Heart className="w-3 h-3 text-rose-500 fill-rose-500" />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-zinc-50 border border-zinc-100 rounded-2xl p-8 text-center text-zinc-400 space-y-1.5">
                  <MessageSquare className="w-6 h-6 mx-auto text-zinc-300" />
                  <p className="text-xs font-medium">O mural de felicitações ainda está em branco.</p>
                  <p className="text-[10px] text-zinc-400">Seja o primeiro a enviar os seus votos aos anfitriões!</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 4. PUBLIC GALLERY */}
        <div className="space-y-6">
          <div className="text-center space-y-1">
            <Camera className="w-8 h-8 mx-auto text-zinc-950" />
            <h3 className="text-xl md:text-2xl font-bold text-zinc-900 font-serif">Partilhar Fotos e Vídeos (Galeria)</h3>
            <p className="text-xs text-zinc-500">Envie as fotografias e vídeos que capturar no evento para a galeria colaborativa!</p>
          </div>

          {/* Toast Notification */}
          {galleryToast && (
            <div className="max-w-md mx-auto bg-zinc-900 border border-zinc-800 text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center justify-between gap-2 animate-fade-in">
              <span className="text-xs font-medium font-sans">{galleryToast}</span>
              <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-bold font-mono">OK</span>
            </div>
          )}

          <div className="bg-zinc-50 border border-zinc-150 p-6 rounded-3xl max-w-lg mx-auto space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-zinc-600 block">O seu Nome</label>
              <input
                type="text"
                placeholder="Ex: Clara Costa"
                value={uploadedAuthor}
                onChange={e => setUploadedAuthor(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg focus:outline-zinc-400"
              />
            </div>

            {/* Primary Multi-File Device Upload Section */}
            <div className="border-2 border-dashed border-zinc-200 bg-white hover:bg-zinc-100 hover:border-zinc-400 rounded-2xl p-6 text-center transition-all cursor-pointer relative group">
              <input 
                type="file" 
                multiple
                accept="image/*,video/*" 
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                onChange={handleMultipleFilesPublic}
              />
              <Upload className="w-8 h-8 mx-auto text-zinc-400 group-hover:text-zinc-600 mb-2 transition-colors animate-bounce" />
              <span className="text-xs font-bold text-zinc-950 block">Escolher Fotos/Vídeos do Dispositivo</span>
              <span className="text-[10px] text-zinc-400 block mt-1">Carregue quantas fotos ou vídeos quiser em simultâneo!</span>
            </div>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-zinc-200"></div>
              <span className="flex-shrink mx-3 text-[9px] text-zinc-400 font-bold uppercase tracking-wider">Ou carregar por link direto</span>
              <div className="flex-grow border-t border-zinc-200"></div>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); handleUploadPhotoSimulation(); }} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-zinc-600 block">Tipo de Arquivo</label>
                  <div className="flex gap-4 pt-1.5">
                    <label className="flex items-center gap-1.5 text-xs text-zinc-700 cursor-pointer font-semibold">
                      <input 
                        type="radio" 
                        name="pubMediaType" 
                        checked={uploadedType === 'image'}
                        onChange={() => setUploadedType('image')}
                        className="accent-zinc-900"
                      />
                      Foto
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-zinc-700 cursor-pointer font-semibold">
                      <input 
                        type="radio" 
                        name="pubMediaType" 
                        checked={uploadedType === 'video'}
                        onChange={() => setUploadedType('video')}
                        className="accent-zinc-900"
                      />
                      Vídeo
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-zinc-600 block">Link Direto da Mídia (Opcional)</label>
                <input
                  type="text"
                  placeholder={uploadedType === 'video' ? 'Ex: https://www.w3schools.com/html/mov_bbb.mp4' : 'Ex: https://images.unsplash.com/...'}
                  value={uploadedUrl}
                  onChange={e => setUploadedUrl(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg font-mono text-[11px] focus:outline-zinc-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-zinc-600 block">Legenda da Publicação (Opcional)</label>
                <input
                  type="text"
                  placeholder="Ex: O casal mais lindo!..."
                  value={uploadedCaption}
                  onChange={e => setUploadedCaption(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg focus:outline-zinc-400"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 text-white text-xs font-bold rounded-xl shadow cursor-pointer transition-all hover:opacity-90"
                style={{ backgroundColor: primaryBg || '#18181b' }}
              >
                Adicionar por Link
              </button>
            </form>
          </div>

          {event.gallery && event.gallery.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {event.gallery.map(img => (
                <div 
                  key={img.id} 
                  onClick={() => setSelectedLightboxItem(img)}
                  className="border border-zinc-100 rounded-2xl overflow-hidden relative group bg-zinc-950 shadow-sm flex flex-col justify-between h-44 cursor-pointer hover:border-zinc-300 transition-all duration-300 hover:shadow-md"
                >
                  <div className="relative w-full h-32 bg-black flex items-center justify-center overflow-hidden">
                    {img.type === 'video' ? (
                      <div className="w-full h-full relative">
                        <video 
                          src={img.url} 
                          className="w-full h-full object-cover pointer-events-none" 
                          preload="metadata"
                        />
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                          <span className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white">
                            <Maximize2 className="w-4 h-4" />
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="w-full h-full relative overflow-hidden">
                        <img 
                          src={img.url} 
                          loading="lazy"
                          className="w-full h-full object-cover hover:scale-105 transition-all duration-300" 
                          alt={img.caption || 'Foto da Galeria'}
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 flex items-center justify-center transition-colors duration-300">
                          <Maximize2 className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                        </div>
                      </div>
                    )}

                    <span className="absolute top-2 left-2 px-1.5 py-0.5 bg-black/60 text-[8px] font-extrabold text-white rounded uppercase tracking-wider font-mono z-10">
                      {img.type || 'image'}
                    </span>
                  </div>

                  <div className="bg-zinc-900/95 p-2 text-[9px] text-zinc-100 flex-1 flex flex-col justify-between">
                    <div className="flex justify-between font-mono">
                      <span className="truncate max-w-[90px] font-semibold text-zinc-300">Por: {img.author}</span>
                      <span className="text-zinc-400">{new Date(img.createdAt).toLocaleTimeString('pt-PT', {hour:'2-digit', minute:'2-digit'})}</span>
                    </div>
                    {img.caption && (
                      <p className="text-zinc-400 truncate text-[8.5px] italic mt-0.5">"{img.caption}"</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 bg-zinc-50 rounded-xl border border-dashed border-zinc-200 max-w-md mx-auto">
              <p className="text-xs text-zinc-500">Seja o primeiro a enviar uma recordação!</p>
            </div>
          )}
        </div>

        {/* 5. FAQs ACCORDION */}
        {event.faqs && event.faqs.length > 0 && (
          <div className="space-y-6">
            <div className="text-center space-y-1">
              <HelpCircle className="w-8 h-8 mx-auto text-zinc-950" />
              <h3 className="text-xl md:text-2xl font-bold text-zinc-900">Perguntas Frequentes (FAQ)</h3>
              <p className="text-xs text-zinc-500">Ficou com dúvidas? Consulte algumas das respostas rápidas preparadas por nós.</p>
            </div>

            <div className="max-w-xl mx-auto space-y-2">
              {event.faqs.map((faq, index) => {
                const isExpanded = expandedFaqIndex === index;
                return (
                  <div key={index} className="border border-zinc-150 rounded-xl overflow-hidden bg-zinc-50">
                    <button
                      type="button"
                      onClick={() => setExpandedFaqIndex(isExpanded ? null : index)}
                      className="w-full p-4 text-left font-semibold text-xs text-zinc-900 flex justify-between items-center cursor-pointer hover:bg-zinc-100/50"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown className={`w-4 h-4 text-zinc-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>
                    
                    {isExpanded && (
                      <div className="p-4 bg-white border-t border-zinc-100 text-xs text-zinc-600 leading-relaxed font-sans">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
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
                <span>{new Date(selectedLightboxItem.createdAt).toLocaleDateString('pt-PT')} às {new Date(selectedLightboxItem.createdAt).toLocaleTimeString('pt-PT', {hour: '2-digit', minute: '2-digit'})}</span>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
