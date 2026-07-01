import { AppEvent, Guest, Table, ReminderConfig, WhatsAppLog } from './types';

export const INITIAL_EVENTS: AppEvent[] = [
  {
    id: 'ev-1',
    name: 'Casamento João & Ana',
    subdomain: 'joao-e-ana',
    logoUrl: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=150&h=150&fit=crop&q=80',
    coverUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=1200&h=600&fit=crop&q=80',
    videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4', // Demo video
    story: 'Conhecemo-nos na faculdade de arquitetura em 2019. O que começou com partilha de lapiseiras e discussões sobre o Brutalismo, rapidamente se tornou numa história de amor para a vida inteira. Em 2024, no topo da Serra da Estrela, o João fez a grande pergunta, e a Ana, entre lágrimas, disse o Sim mais fácil da sua vida.',
    date: '2026-09-12',
    time: '16:00',
    location: 'Quinta da Lapinha, Sintra',
    mapsUrl: 'https://maps.google.com/?q=Quinta+da+Lapinha+Sintra',
    dressCode: 'Formal Elegante (Evitar tons de branco e bege)',
    themeColor: '#EC4899', // Pink
    accentColor: '#FDF2F8',
    fontFamily: 'font-serif',
    hashtag: '#JoaoEAna2026',
    contact: '+351 912 345 678',
    musicUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', // Sample romantic audio
    faqs: [
      { question: 'Existe estacionamento no local?', answer: 'Sim, a Quinta dispõe de parque de estacionamento privado e gratuito com segurança.' },
      { question: 'Os acompanhantes precisam de confirmação?', answer: 'Sim, por favor indique o número exato de acompanhantes no formulário de RSVP para garantir o lugar na mesa.' },
      { question: 'Até quando posso confirmar?', answer: 'Agradecemos as confirmações até ao dia 12 de Agosto de 2026.' }
    ],
    program: [
      { time: '16:00', title: 'Cerimónia Civil', description: 'Nos jardins principais da Quinta' },
      { time: '17:30', title: 'Cocktail & Fotos', description: 'Momento de convívio com música ao vivo' },
      { time: '19:30', title: 'Jantar Presidencial', description: 'Serviço de banquete no salão de vidro' },
      { time: '22:30', title: 'Abertura de Pista', description: 'Corte do bolo e dança dos noivos' }
    ],
    presents: [
      { id: 'p-1', name: 'Contribuição Lua de Mel na Islândia', price: 250, boughtBy: 'Pedro Silva', received: true },
      { id: 'p-2', name: 'Faqueiro de Prata Vintage', price: 180, boughtBy: undefined, received: false },
      { id: 'p-3', name: 'Máquina de Café Espresso XP', price: 120, boughtBy: 'Clara Costa', received: true },
      { id: 'p-4', name: 'Aspirador Robot Inteligente', price: 300, boughtBy: undefined, received: false }
    ],
    gallery: [
      { id: 'g-1', url: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&fit=crop&q=80', type: 'image', caption: 'O nosso noivado', author: 'Ana Clara', createdAt: '2026-06-20T10:00:00Z' },
      { id: 'g-2', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600&fit=crop&q=80', type: 'image', caption: 'Sessão fotográfica Sintra', author: 'João', createdAt: '2026-06-22T14:30:00Z' }
    ],
    wishes: [
      { id: 'w-1', name: 'Maria Silva', message: 'Muitas felicidades para esta nova e maravilhosa jornada! Que o vosso amor cresça a cada dia.', createdAt: '2026-06-29T10:30:00Z' },
      { id: 'w-2', name: 'Carlos Santos', message: 'Um grande abraço para o casal! Que seja uma noite inesquecível e cheia de alegria.', createdAt: '2026-06-30T15:45:00Z' }
    ],
    finances: [
      { id: 'f-1', description: 'Sinal da Quinta da Lapinha', value: 2000, category: 'Espaço', status: 'pago' },
      { id: 'f-2', description: 'Serviço de Catering (50%)', value: 3500, category: 'Alimentação', status: 'pendente' },
      { id: 'f-3', description: 'Fotografia & Vídeo Profissional', value: 1500, category: 'Audiovisual', status: 'pago' },
      { id: 'f-4', description: 'Decoração Floral e Bouquet', value: 800, category: 'Decoração', status: 'pendente' }
    ],
    ownerEmail: 'diavangiluakiamesso@gmail.com', // Bootstrapped user as admin
    createdAt: '2026-01-10T12:00:00Z'
  },
  {
    id: 'ev-2',
    name: '15 Anos Isabel',
    subdomain: 'isabel-15',
    logoUrl: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=150&h=150&fit=crop&q=80',
    coverUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=1200&h=600&fit=crop&q=80',
    story: 'A Isabel vai celebrar os seus 15 anos numa noite repleta de magia, brilho e dança! Preparámos uma mega produção de luzes e neon para dançarmos até o sol raiar.',
    date: '2026-10-24',
    time: '20:00',
    location: 'Studio Neon Club, Porto',
    dressCode: 'Gala com detalhes fluorescentes/Brilho',
    themeColor: '#8B5CF6', // Purple
    accentColor: '#F5F3FF',
    fontFamily: 'font-sans',
    hashtag: '#IsabelNeon15',
    contact: '+351 933 444 555',
    faqs: [
      { question: 'Há transporte da estação?', answer: 'Sim, teremos uma carrinha shuttle a sair da Estação de Campanhã a cada 20 minutos entre as 19h30 e as 21h00.' }
    ],
    program: [
      { time: '20:00', title: 'Entrada dos Convidados', description: 'Passadeira vermelha e fotos de neon' },
      { time: '21:30', title: 'Jantar Volante', description: 'Finger foods e cocktails sem álcool' },
      { time: '23:00', title: 'A Valsa Tradicional', description: 'Momento solene com a família' },
      { time: '23:30', title: 'Abertura da Pista com DJ', description: 'Neon party e pulseiras LED' }
    ],
    presents: [
      { id: 'p-10', name: 'Vale Oferta FNAC', price: 50, boughtBy: undefined, received: false },
      { id: 'p-11', name: 'Câmara Instantânea Fujifilm', price: 90, boughtBy: 'Tia Paula', received: true }
    ],
    gallery: [],
    finances: [
      { id: 'f-10', description: 'Aluguer do Club', value: 1200, category: 'Espaço', status: 'pago' },
      { id: 'f-11', description: 'Cabine de Fotos Neon', value: 450, category: 'Entretenimento', status: 'pago' }
    ],
    ownerEmail: 'isabel.mae@gmail.com',
    createdAt: '2026-03-15T09:00:00Z'
  },
  {
    id: 'ev-3',
    name: 'Conferência Tech 2026',
    subdomain: 'tech-conf',
    logoUrl: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=150&h=150&fit=crop&q=80',
    coverUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&h=600&fit=crop&q=80',
    story: 'O maior ponto de encontro para programadores, designers e entusiastas de IA em Portugal. Partilha de conhecimento e networking excecional.',
    date: '2026-11-05',
    time: '09:00',
    location: 'Centro de Congressos de Lisboa',
    dressCode: 'Casual Business/Smart Casual',
    themeColor: '#0EA5E9', // Sky Blue
    accentColor: '#F0F9FF',
    fontFamily: 'font-mono',
    hashtag: '#TechConf2026',
    contact: 'contacto@techconf.pt',
    faqs: [
      { question: 'Dá direito a certificado?', answer: 'Sim, todos os participantes inscritos receberão um certificado digital de participação por e-mail.' }
    ],
    program: [
      { time: '09:00', title: 'Credenciação & Welcome Coffee', description: 'Abertura de portas e entrega de crachás' },
      { time: '10:00', title: 'Keynote de Abertura: Futuro da IA', description: 'Apresentação das novas tendências globais' },
      { time: '13:00', title: 'Networking Lunch', description: 'Almoço incluído na zona de exposições' },
      { time: '15:30', title: 'Mesa Redonda: Engenharia de Prompt', description: 'Com especialistas nacionais e internacionais' }
    ],
    presents: [],
    gallery: [],
    finances: [],
    ownerEmail: 'diavangiluakiamesso@gmail.com', // Admin access too
    createdAt: '2026-05-01T15:00:00Z'
  }
];

export const INITIAL_GUESTS: Guest[] = [
  // Casamento João & Ana
  {
    id: 'gst-1',
    eventId: 'ev-1',
    name: 'Maria Silva',
    phone: '+351 911 111 111',
    email: 'maria.silva@gmail.com',
    group: 'Família Noiva',
    tableId: 'tbl-1',
    companionsCount: 2,
    status: 'pendente',
    qrCode: '8F4KD82J93K',
    checkedIn: false,
    checkedInAt: null,
    checkedOut: false,
    checkedOutAt: null,
    notes: 'Vegetariana, alérgica a marisco.'
  },
  {
    id: 'gst-2',
    eventId: 'ev-1',
    name: 'Carlos Santos',
    phone: '+351 922 222 222',
    email: 'carlos.santos@yahoo.com',
    group: 'Amigos Noivo',
    tableId: 'tbl-2',
    companionsCount: 0,
    status: 'presente',
    qrCode: 'K87AH9F2P5D',
    checkedIn: true,
    checkedInAt: '2026-07-01T18:42:15Z',
    checkedOut: false,
    checkedOutAt: null,
    notes: 'Vem de boleia com o Pedro.'
  },
  {
    id: 'gst-3',
    eventId: 'ev-1',
    name: 'Clara Costa',
    phone: '+351 933 333 333',
    email: 'clara.costa@outlook.pt',
    group: 'VIP / Padrinhos',
    tableId: 'tbl-1',
    companionsCount: 1,
    status: 'pendente',
    qrCode: 'P98YT54RE10',
    checkedIn: false,
    checkedInAt: null,
    checkedOut: false,
    checkedOutAt: null,
    notes: 'Madrinha de casamento.'
  },
  {
    id: 'gst-4',
    eventId: 'ev-1',
    name: 'Sofia Henriques',
    phone: '+351 966 666 666',
    email: 'sofia.h@gmail.com',
    group: 'Trabalho Noiva',
    tableId: null,
    companionsCount: 1,
    status: 'pendente',
    qrCode: 'QR_PEND_SOFIA',
    checkedIn: false,
    checkedInAt: null,
    checkedOut: false,
    checkedOutAt: null
  },
  {
    id: 'gst-5',
    eventId: 'ev-1',
    name: 'Rita Oliveira',
    phone: '+351 911 222 333',
    email: 'rita.oliveira@gmail.com',
    group: 'Família Noivo',
    tableId: 'tbl-2',
    companionsCount: 3,
    status: 'presente',
    qrCode: 'M987B543C12',
    checkedIn: true,
    checkedInAt: '2026-07-01T18:45:10Z',
    checkedOut: true,
    checkedOutAt: '2026-07-01T23:10:00Z',
    notes: 'Precisa de cadeira de bebé.'
  },
  {
    id: 'gst-6',
    eventId: 'ev-1',
    name: 'Bruno Ramos',
    phone: '+351 915 555 444',
    email: 'bruno.ramos@sapo.pt',
    group: 'Amigos Noiva',
    tableId: null,
    companionsCount: 0,
    status: 'recusado',
    qrCode: 'QR_RECL_BRUNO',
    checkedIn: false,
    checkedInAt: null,
    checkedOut: false,
    checkedOutAt: null
  },

  // 15 Anos Isabel
  {
    id: 'gst-20',
    eventId: 'ev-2',
    name: 'Ana Carolina (Melhor Amiga)',
    phone: '+351 922 454 545',
    email: 'carolina.neon@gmail.com',
    group: 'Amigos Escola',
    tableId: 'tbl-10',
    companionsCount: 0,
    status: 'pendente',
    qrCode: 'ISA_984KDJ83',
    checkedIn: false,
    checkedInAt: null,
    checkedOut: false,
    checkedOutAt: null
  },
  {
    id: 'gst-21',
    eventId: 'ev-2',
    name: 'Tio Carlos Martins',
    phone: '+351 911 444 777',
    email: 'carlos.martins@mail.com',
    group: 'Família',
    tableId: 'tbl-11',
    companionsCount: 2,
    status: 'pendente',
    qrCode: 'ISA_784FJS92',
    checkedIn: false,
    checkedInAt: null,
    checkedOut: false,
    checkedOutAt: null
  }
];

export const INITIAL_TABLES: Table[] = [
  // Casamento João & Ana
  { id: 'tbl-1', eventId: 'ev-1', name: 'Mesa 01 (Família)', capacity: 8 },
  { id: 'tbl-2', eventId: 'ev-1', name: 'Mesa 02 (Amigos)', capacity: 10 },
  { id: 'tbl-3', eventId: 'ev-1', name: 'Mesa 08 (VIP)', capacity: 6 },
  // 15 Anos Isabel
  { id: 'tbl-10', eventId: 'ev-2', name: 'Mesa Neon Core', capacity: 12 },
  { id: 'tbl-11', eventId: 'ev-2', name: 'Mesa Família', capacity: 8 }
];

export const INITIAL_REMINDERS: ReminderConfig[] = [
  {
    id: 'rem-1',
    eventId: 'ev-1',
    daysBefore: 30,
    title: 'Faltam 30 dias!',
    messageTemplate: 'Olá {NOME_CONVIDADO}! Faltam apenas 30 dias para o nosso grande dia! 🎉 Relembramos que podes consultar todos os detalhes, confirmar presenças adicionais e acompanhar o programa através do nosso Convite Digital: {LINK_CONVITE}. Grande abraço!',
    active: true
  },
  {
    id: 'rem-2',
    eventId: 'ev-1',
    daysBefore: 7,
    title: 'Falta uma semana!',
    messageTemplate: 'Olá {NOME_CONVIDADO}! Falta apenas 1 semana (7 dias) para o nosso grande dia! 🌟 Para facilitar a tua entrada e agilizar a recepção, aqui tens o teu passe de entrada individual com QR Code: {LINK_QR_CODE} (Código: {CODIGO_QR}). Localização do Evento no GPS: {LINK_MAPS}. Mal podemos esperar para celebrar contigo!',
    active: true
  },
  {
    id: 'rem-3',
    eventId: 'ev-1',
    daysBefore: 1,
    title: 'É amanhã!',
    messageTemplate: 'É amanhã, {NOME_CONVIDADO}! 🎉 Não te esqueças do teu QR Code individual para entrada: {LINK_QR_CODE}. Início do evento: {HORARIO}. Dress Code sugerido: {DRESS_CODE}. Detalhes e GPS em: {LINK_CONVITE}. Vemo-nos lá!',
    active: true
  },
  {
    id: 'rem-4',
    eventId: 'ev-1',
    daysBefore: 0,
    title: 'No próprio dia!',
    messageTemplate: 'Chegou o grande dia, {NOME_CONVIDADO}! 🎉 Estamos muito felizes por partilhar este momento contigo. Horário de início: {HORARIO}. Local: {LOCALIZACAO}. Abre o GPS aqui: {LINK_MAPS}. Lembra-te de trazer o teu QR Code de acesso: {LINK_QR_CODE} (Código: {CODIGO_QR}). Até já!',
    active: true
  }
];

export const INITIAL_WHATSAPP_LOGS: WhatsAppLog[] = [
  {
    id: 'wl-1',
    eventId: 'ev-1',
    guestId: 'gst-2',
    guestName: 'Carlos Santos',
    phone: '+351 922 222 222',
    message: 'Olá Carlos Santos. A tua presença foi confirmada. Segue o teu QR Code de acesso: K87AH9F2P5D. Mostra este código na entrada Quinta da Lapinha, Sintra.',
    status: 'enviado',
    type: 'confirmacao',
    timestamp: '2026-07-01T18:42:15Z'
  }
];

// Helper functions for localStorage state sync
export function getStoredData<T>(key: string, defaultValue: T): T {
  try {
    const data = localStorage.getItem(`eventhub_${key}`);
    return data ? JSON.parse(data) : defaultValue;
  } catch (e) {
    console.error(`Error loading state ${key}`, e);
    return defaultValue;
  }
}

export function setStoredData<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`eventhub_${key}`, JSON.stringify(value));
  } catch (e) {
    console.error(`Error saving state ${key}`, e);
    // If quota is exceeded, try to compress or handle cleanly
    if (e instanceof Error && e.name === 'QuotaExceededError') {
      console.warn("Storage quota exceeded! Clean up or compress images.");
    }
  }
}

// Generate unique ID
export function generateId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).substr(2, 9)}`;
}

// Generate secure clean alphanumeric QR Code
export function generateQRCodeValue(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 11; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Compress images client-side to keep base64 sizes small (e.g., 30-50KB) and prevent QuotaExceededError in localStorage
export function compressImage(file: File, maxWidth: number = 800, maxHeight: number = 800, quality: number = 0.75): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Calculate new dimensions to maintain aspect ratio
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        
        try {
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(dataUrl);
        } catch (error) {
          resolve(e.target?.result as string);
        }
      };
      img.onerror = () => {
        resolve(e.target?.result as string);
      };
      img.src = e.target?.result as string;
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}
