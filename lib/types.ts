export type ServiceId =
  | 'assignment-papers'
  | 'assignment-booklets'
  | 'project-reports';

export type Language = 'English' | 'Hindi' | 'Telugu' | 'Urdu';
export type ScriptStyle = 'Neat print' | 'Cursive' | 'Exam style';
export type Urgency = 'standard' | 'express';
export type CollectionMethod = 'studio' | 'doorstep';
export type PaymentMethod = 'online' | 'at-collection';
export type WritingSurface = 'booklet' | 'paper';
export type BookletPlan = '3-day' | '2-day' | '1-day';
export type ProjectBinding = 'thermal' | 'spiral' | 'none';

export type OrderStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'writing'
  | 'ready'
  | 'collected'
  | 'cancelled';

export interface Service {
  id: ServiceId;
  name: string;
  unit: 'page' | 'sheet' | 'booklet';
  pricePerPage: number;
  flatPrice?: number;
  minPages: number;
  standardDays: number;
  expressDays: number;
  blurb: string;
  detail: string;
}

export interface Quote {
  base: number;
  languageFee: number;
  rushFee: number;
  pickupFee: number;
  total: number;
  workingDays: number;
  readyBy: string;
  writingSurface?: WritingSurface;
  bookletPlan?: BookletPlan;
  booklets?: number;
  sheets?: number;
  projectBinding?: ProjectBinding;
}

export interface Customer {
  name: string;
  phone: string;
  email: string;
  whatsapp: boolean;
}

export interface OrderInput {
  customer: Customer;
  serviceId: ServiceId;
  subject: string;
  topic: string;
  pages: number;
  language: Language;
  style: ScriptStyle;
  urgency: Urgency;
  notes?: string;
  collectionMethod: CollectionMethod;
  locationId: string;
  address?: string;
  paymentMethod: PaymentMethod;
  writingSurface?: WritingSurface;
  bookletPlan?: BookletPlan;
  booklets?: number;
  projectBinding?: ProjectBinding;
}

export interface PriceBreakdown {
  base: number;
  languageFee: number;
  rushFee: number;
  pickupFee: number;
  total: number;
  writingSurface?: WritingSurface;
  bookletPlan?: BookletPlan;
  booklets?: number;
  sheets?: number;
  projectBinding?: ProjectBinding;
}

export interface PaymentInfo {
  method: PaymentMethod;
  status: 'pending' | 'paid' | 'due' | 'failed';
  amount: number;
  paymentId?: string;
  paidAt?: string;
}

export interface CollectionInfo {
  method: CollectionMethod;
  locationId: string;
  locationName: string;
  address?: string;
}

export interface StatusEvent {
  status: OrderStatus;
  at: string;
  note?: string;
}

export interface Review {
  rating: number;
  message: string;
  createdAt: string;
}

export interface PublicReview {
  orderId: string;
  customerName: string;
  serviceName: string;
  locationName: string;
  rating: number;
  message: string;
  createdAt: string;
}

export interface Order {
  id: string;
  createdAt: string;
  updatedAt: string;
  customer: Customer;
  serviceId: ServiceId;
  serviceName: string;
  subject: string;
  topic: string;
  pages: number;
  language: Language;
  style: ScriptStyle;
  urgency: Urgency;
  notes?: string;
  collection: CollectionInfo;
  payment: PaymentInfo;
  pricing: PriceBreakdown;
  workingDays: number;
  estimatedReady: string;
  status: OrderStatus;
  history: StatusEvent[];
  adminNote?: string;
  review?: Review;
}

export interface Availability {
  capacity: number;
  active: number;
  remaining: number;
  state: 'open' | 'full';
  nextSlotAt: string | null;
  activeOrders: Array<{
    id: string;
    serviceName: string;
    estimatedReady: string;
    status: OrderStatus;
  }>;
}
