/** Domain types shared across the CareSync frontend. */

export type Role = "admin" | "operator" | "user";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
  phone?: string;
  bio?: string;
  isVerified?: boolean;
  createdAt?: string;
}

export type DepartmentSlug =
  | "cardiology"
  | "neurology"
  | "pediatrics"
  | "dermatology"
  | "orthopedics"
  | "general-medicine";

export interface Department {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  doctorCount?: number;
  image?: string;
}

export interface Clinic {
  id: string;
  name: string;
  location: string;
  city?: string;
  phone?: string;
  departments?: string[];
  description?: string;
}

export interface Doctor {
  id: string;
  /** Backend user account behind this profile (admin actions only). */
  userId?: string;
  name: string;
  specialty: string;
  department?: string;
  departmentSlug?: DepartmentSlug | string;
  qualifications?: string;
  registrationNo?: string;
  bio?: string;
  photo?: string;
  clinic?: string;
  location?: string;
  city?: string;
  consultationFee: number;
  rating?: number;
  reviewCount?: number;
  isVerified?: boolean;
  experienceYears?: number;
  modes?: ConsultationMode[];
  availableSlots?: Slot[];
}

export type ConsultationMode = "in-person" | "online";

export interface Slot {
  id: string;
  doctorId: string;
  date: string;
  startTime: string;
  endTime: string;
  fee: number;
  mode: ConsultationMode;
  isBooked?: boolean;
}

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "in-progress"
  | "completed"
  | "cancelled";

export interface Appointment {
  id: string;
  bookingRef: string;
  doctor: Pick<Doctor, "id" | "name" | "specialty" | "photo" | "clinic">;
  patient: Pick<User, "id" | "name" | "email" | "avatar"> & { phone?: string };
  slot: Pick<Slot, "id" | "date" | "startTime" | "endTime" | "mode">;
  mode: ConsultationMode;
  fee: number;
  status: AppointmentStatus;
  attended?: boolean;
  /** Patient consent for per-appointment history sharing (backend flag). */
  shareHistory?: boolean;
  payment?: Payment;
  symptoms?: string;
  medicalHistory?: string;
  prescription?: Prescription;
  createdAt: string;
  updatedAt?: string;
}

export type PaymentStatus = "paid" | "unpaid" | "failed" | "refunded" | "pending";

export interface Payment {
  id: string;
  transactionId: string;
  bookingRef: string;
  appointmentId?: string;
  amount: number;
  currency?: string;
  status: PaymentStatus;
  method?: string;
  paidAt?: string;
  createdAt: string;
}

export interface Medicine {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

export interface Prescription {
  id: string;
  appointmentId: string;
  doctorName: string;
  patientName: string;
  diagnosis?: string;
  medicines: Medicine[];
  advice?: string;
  notes?: string;
  issuedAt: string;
}

export interface Review {
  id: string;
  patientName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

/* ---------- Analytics ---------- */

export interface OperatorAnalytics {
  totalAppointments: number;
  totalRevenue: number;
  averageRating: number;
  completedAppointments?: number;
  pendingAppointments?: number;
  monthly: { month: string; appointments: number; revenue: number }[];
}

export interface AdminAnalytics {
  totalRevenue: number;
  totalUsers: number;
  activeAppointments: number;
  topSpecialties: { name: string; count: number }[];
  monthlyRevenue?: { month: string; revenue: number }[];
}

/* ---------- Auth ---------- */

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: Extract<Role, "user" | "operator">;
  profileImage?: string;
}

/* ---------- AI assistant ---------- */

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  recommendedDepartment?: string;
  recommendedSpecialistIds?: string[];
  createdAt: string;
}

export interface ChatReply {
  reply: string;
  recommendedDepartment?: string;
  recommendedSpecialistIds?: string[];
}

/* ---------- Contact ---------- */

export interface ContactPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface SupportTicket {
  id: string;
  ticketId: string;
}
