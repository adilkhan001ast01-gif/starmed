export type ISODateString = string;

export type PreferredChannel = 'phone' | 'whatsapp' | 'sms' | 'email';

export type RequestSource =
  | 'website'
  | 'phone'
  | 'whatsapp'
  | 'instagram'
  | 'recommendation';

export type RequestStatus =
  | 'new'
  | 'contacted'
  | 'selecting-time'
  | 'booked'
  | 'confirmed'
  | 'arrived'
  | 'completed'
  | 'declined'
  | 'no-contact'
  | 'cancelled'
  | 'no-show'
  | 'archived';

export type AppointmentStatus =
  | 'scheduled'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'no-show';

export type ConfirmationStatus = 'pending' | 'confirmed' | 'declined';

export type TaskStatus = 'new' | 'in-progress' | 'completed' | 'cancelled';
export type TaskPriority = 'normal' | 'high';
export type TaskType = 'call' | 'confirmation' | 'follow-up' | 'appointment' | 'other';

export type ServiceCategory = 'consultation' | 'diagnostics' | 'procedure';

export interface Patient {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  birthDate?: ISODateString;
  preferredChannel: PreferredChannel;
  consentGiven: boolean;
  responsibleUserId: string;
  note?: string;
  isArchived: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface Service {
  id: string;
  name: string;
  category: ServiceCategory;
  durationMinutes: number;
  price?: number;
  description: string;
  doctorIds: string[];
  isActive: boolean;
  imageUrl?: string;
}

export interface CRMRequest {
  id: string;
  patientId: string;
  serviceId?: string;
  source: RequestSource;
  status: RequestStatus;
  responsibleUserId: string;
  description: string;
  nextActionAt?: ISODateString;
  lossReason?: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface Appointment {
  id: string;
  patientId: string;
  requestId?: string;
  serviceId: string;
  doctorId: string;
  startAt: ISODateString;
  endAt: ISODateString;
  status: AppointmentStatus;
  confirmationStatus: ConfirmationStatus;
  cancellationReason?: string;
  note?: string;
  createdBy: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface CRMTask {
  id: string;
  title: string;
  description?: string;
  type: TaskType;
  patientId?: string;
  requestId?: string;
  appointmentId?: string;
  assignedTo: string;
  dueAt: ISODateString;
  priority: TaskPriority;
  status: TaskStatus;
  completedAt?: ISODateString;
  createdBy: string;
  createdAt: ISODateString;
}

export interface ClinicUser {
  id: string;
  fullName: string;
  role: 'administrator' | 'doctor' | 'senior-administrator' | 'manager';
  initials: string;
  specialization?: string;
}

export interface DashboardSummary {
  newRequests: number;
  appointmentsToday: number;
  completedToday: number;
  overdueTasks: number;
  conversionPercent: number;
}

export interface CRMData {
  users: ClinicUser[];
  patients: Patient[];
  services: Service[];
  requests: CRMRequest[];
  appointments: Appointment[];
  tasks: CRMTask[];
}
