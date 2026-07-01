export type EventTheme = 'modern' | 'romantic' | 'tech' | 'classic' | 'vintage';

export interface FAQItem {
  question: string;
  answer: string;
}

export interface ProgramItem {
  time: string;
  title: string;
  description: string;
}

export interface PresentItem {
  id: string;
  name: string;
  price: number;
  boughtBy?: string;
  received: boolean;
}

export interface GalleryItem {
  id: string;
  url: string;
  type: 'image' | 'video';
  caption?: string;
  author: string;
  createdAt: string;
}

export interface FinancialRecord {
  id: string;
  description: string;
  value: number;
  category: string;
  status: 'pago' | 'pendente';
}

export interface Wish {
  id: string;
  name: string;
  message: string;
  createdAt: string;
}

export interface AppEvent {
  id: string;
  name: string;
  logoUrl: string;
  coverUrl: string;
  videoUrl?: string;
  story: string;
  date: string;
  time: string;
  location: string;
  mapsUrl?: string;
  dressCode?: string;
  themeColor: string; // Tailwind bg color class or Hex
  accentColor: string; // Secondary color
  fontFamily: 'font-sans' | 'font-serif' | 'font-mono' | 'font-display';
  hashtag?: string;
  contact: string;
  musicUrl?: string;
  faqs: FAQItem[];
  program: ProgramItem[];
  presents: PresentItem[];
  gallery: GalleryItem[];
  wishes?: Wish[];
  finances: FinancialRecord[];
  ownerEmail: string;
  subdomain: string;
  createdAt: string;
}

export interface Guest {
  id: string;
  eventId: string;
  name: string;
  phone: string;
  email: string;
  group: string; // e.g. "Família", "Amigos Noiva", "VIP"
  tableId: string | null; // references Table.id or name
  companionsCount: number;
  status: 'confirmado' | 'pendente' | 'recusado' | 'presente';
  qrCode: string; // unique code, e.g., '8F4KD82J93K'
  checkedIn: boolean;
  checkedInAt: string | null;
  checkedOut: boolean;
  checkedOutAt: string | null;
  notes?: string;
}

export interface Table {
  id: string;
  eventId: string;
  name: string;
  capacity: number;
}

export interface ReminderConfig {
  id: string;
  eventId: string;
  daysBefore: number; // 30, 7, 1, 0
  title: string;
  messageTemplate: string;
  active: boolean;
}

export interface WhatsAppLog {
  id: string;
  eventId: string;
  guestId: string;
  guestName: string;
  phone: string;
  message: string;
  status: 'enviado' | 'pendente' | 'falhou';
  type: 'convite' | 'confirmacao' | 'lembrete' | 'agradecimento';
  timestamp: string;
}
