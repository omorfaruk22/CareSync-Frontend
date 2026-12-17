/**
 * Raw backend document → CareSync frontend domain type mappers.
 *
 * The backend (Express/Mongoose) returns its own shapes
 * (`professionalName`, `averageRating`, `paymentStatus`, `Pending`, …);
 * the UI works with the assignment's domain model (`name`, `rating`,
 * lowercase statuses, `in-person` modes, …). Every service layer call goes
 * through these mappers so components never see raw wire formats.
 */
import type {
  Appointment,
  AppointmentStatus,
  Clinic,
  Department,
  Doctor,
  Medicine,
  Payment,
  PaymentStatus,
  Prescription,
  Review,
  Slot,
  User,
} from "@/types";

type Raw = Record<string, unknown>;

const str = (value: unknown, fallback = ""): string =>
  typeof value === "string" ? value : fallback;

const num = (value: unknown, fallback = 0): number =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

const bool = (value: unknown): boolean => value === true;

/** Mongo `_id` (or a plain `id`). */
export function docId(raw: Raw | null | undefined): string {
  if (!raw || typeof raw !== "object") return "";
  return str(raw._id ?? raw.id);
}

function isRaw(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** URL-safe slug from a department/clinic name. */
export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Local `YYYY-MM-DD` for a date-ish value. */
export function dateKey(value: unknown): string {
  const date = value instanceof Date ? value : new Date(str(value));
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Local 24h `HH:MM` for a date-ish value. */
export function timeHHMM(value: unknown): string {
  const date = value instanceof Date ? value : new Date(str(value));
  if (Number.isNaN(date.getTime())) return "";
  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
}

/** Wrap rows in the `{ data, meta }` pagination envelope the UI expects. */
export function paginate<T>(
  rows: T[],
  page = 1,
  limit?: number,
): { data: T[]; meta: { page: number; limit: number; total: number; totalPages: number } } {
  const safePage = Math.max(1, page);
  const safeLimit = Math.max(1, limit ?? Math.max(1, rows.length));
  const start = (safePage - 1) * safeLimit;
  return {
    data: rows.slice(start, start + safeLimit),
    meta: {
      page: safePage,
      limit: safeLimit,
      total: rows.length,
      totalPages: Math.max(1, Math.ceil(rows.length / safeLimit)),
    },
  };
}

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

const ROLE_MAP: Record<string, User["role"]> = {
  admin: "admin",
  operator: "operator",
  doctor: "operator",
  clinic: "operator",
};

/** Backend user (`Admin`/`Operator`/`User`) → frontend role vocabulary. */
export function mapUser(raw: Raw): User {
  const status = str(raw.status, "active");
  return {
    id: docId(raw),
    name: str(raw.name),
    email: str(raw.email),
    role: ROLE_MAP[str(raw.role).toLowerCase()] ?? "user",
    avatar: str(raw.avatar) || undefined,
    phone: str(raw.phone) || undefined,
    bio: str(raw.bio) || undefined,
    isVerified: status === "active",
    createdAt: str(raw.createdAt) || undefined,
  };
}

/* ------------------------------------------------------------------ */
/* Catalog                                                             */
/* ------------------------------------------------------------------ */

export function mapDepartment(raw: Raw): Department {
  const name = str(raw.name);
  return {
    id: docId(raw),
    name,
    slug: slugify(name),
    description: str(raw.description) || undefined,
  };
}

export function mapClinic(raw: Raw): Clinic {
  return {
    id: docId(raw),
    name: str(raw.name),
    location: str(raw.address),
    phone: str(raw.contact) || undefined,
    description: str(raw.description) || undefined,
  };
}

export function mapDoctor(raw: Raw): Doctor {
  const department = isRaw(raw.department) ? raw.department : null;
  const clinic = isRaw(raw.clinic) ? raw.clinic : null;
  const departmentName = department ? str(department.name) : "";
  const qualifications = Array.isArray(raw.qualifications)
    ? raw.qualifications.map((item) => str(item)).filter(Boolean)
    : [];

  const user = typeof raw.user === "string" ? raw.user : isRaw(raw.user) ? docId(raw.user) : undefined;

  return {
    id: docId(raw),
    userId: user || undefined,
    name: str(raw.professionalName),
    specialty: departmentName || "Medical specialist",
    department: departmentName || undefined,
    departmentSlug: departmentName ? slugify(departmentName) : undefined,
    qualifications: qualifications.length ? qualifications.join(", ") : undefined,
    registrationNo: str(raw.registrationNumber) || undefined,
    bio: str(raw.biography) || undefined,
    photo: str(raw.photo) || undefined,
    clinic: clinic ? str(clinic.name) : undefined,
    location: str(raw.location) || undefined,
    consultationFee: num(raw.consultationFee),
    rating: num(raw.averageRating),
    reviewCount: num(raw.reviewCount),
    isVerified: str(raw.verification) === "verified",
    experienceYears: num(raw.experience),
  };
}

export function mapSlot(raw: Raw): Slot {
  const startAt = str(raw.startAt);
  const endAt = str(raw.endAt);
  return {
    id: docId(raw),
    doctorId: str(raw.doctor),
    date: dateKey(startAt),
    startTime: timeHHMM(startAt),
    endTime: timeHHMM(endAt),
    fee: num(raw.fee),
    mode: str(raw.mode) === "Online" ? "online" : "in-person",
    isBooked: str(raw.status) === "reserved",
  };
}

export function mapReview(raw: Raw): Review {
  return {
    id: docId(raw),
    // The backend never exposes patient identities in public reviews.
    patientName: "Verified CareSync patient",
    rating: num(raw.rating, 5),
    comment: str(raw.feedback),
    createdAt: str(raw.createdAt),
  };
}

/* ------------------------------------------------------------------ */
/* Appointments                                                        */
/* ------------------------------------------------------------------ */

const APPOINTMENT_STATUSES: Record<string, AppointmentStatus> = {
  Pending: "pending",
  Confirmed: "confirmed",
  "In-Progress": "in-progress",
  Completed: "completed",
  Cancelled: "cancelled",
};

export function mapAppointment(raw: Raw): Appointment {
  const doctor = isRaw(raw.doctor) ? raw.doctor : null;
  const patient = isRaw(raw.patient) ? raw.patient : null;
  const slotRaw = isRaw(raw.slot) ? raw.slot : null;
  const appointmentDate = str(raw.appointmentDate);
  const bookingReference = str(raw.bookingReference);
  const paymentStatus = str(raw.paymentStatus) === "Paid" ? "paid" : "unpaid";

  return {
    id: docId(raw),
    bookingRef: bookingReference,
    doctor: {
      id: doctor ? docId(doctor) : str(raw.doctor),
      name: doctor ? str(doctor.professionalName) : "CareSync specialist",
      specialty:
        doctor && isRaw(doctor.department)
          ? str(doctor.department.name)
          : "",
      photo: doctor ? str(doctor.photo) || undefined : undefined,
      clinic: doctor && isRaw(doctor.clinic)
        ? str(doctor.clinic.name)
        : undefined,
    },
    patient: {
      id: patient ? docId(patient) : str(raw.patient),
      name: patient ? str(patient.name) : "",
      email: patient ? str(patient.email) : "",
      avatar: patient ? str(patient.avatar) || undefined : undefined,
      phone: patient ? str(patient.phone) || undefined : undefined,
    },
    slot: {
      id: slotRaw ? docId(slotRaw) : str(raw.slot),
      date: dateKey(appointmentDate),
      startTime: timeHHMM(appointmentDate),
      // The backend stores the slot start on the appointment; the duration
      // lives on the (unpopulated) slot document.
      endTime: slotRaw ? timeHHMM(slotRaw.endAt) : "",
      mode: str(raw.mode) === "Online" ? "online" : "in-person",
    },
    mode: str(raw.mode) === "Online" ? "online" : "in-person",
    fee: num(raw.amount),
    status: APPOINTMENT_STATUSES[str(raw.status)] ?? "pending",
    attended: bool(raw.attended),
    shareHistory: bool(raw.shareHistory),
    payment: {
      id: docId(raw) ? `${docId(raw)}-payment` : "",
      transactionId: "",
      bookingRef: bookingReference,
      amount: num(raw.amount),
      status: paymentStatus as PaymentStatus,
      createdAt: str(raw.createdAt),
    },
    createdAt: str(raw.createdAt),
    updatedAt: str(raw.updatedAt) || undefined,
  };
}

/* ------------------------------------------------------------------ */
/* Payments                                                            */
/* ------------------------------------------------------------------ */

export function mapPayment(raw: Raw): Payment {
  const status = str(raw.status);
  const gatewayState = str(raw.gatewayState);
  let mapped: PaymentStatus = "unpaid";
  if (status === "Paid") mapped = "paid";
  else if (gatewayState === "failed") mapped = "failed";

  return {
    id: docId(raw),
    transactionId: str(raw.transactionId),
    bookingRef: str(raw.bookingReference),
    appointmentId: str(raw.appointment) || undefined,
    amount: num(raw.amount),
    currency: str(raw.currency, "BDT"),
    status: mapped,
    method: str(raw.gateway, "SSLCommerz"),
    paidAt: str(raw.paidAt) || undefined,
    createdAt: str(raw.createdAt),
  };
}

/* ------------------------------------------------------------------ */
/* Prescriptions                                                       */
/* ------------------------------------------------------------------ */

interface PrescriptionDetails {
  diagnosis?: string;
  medicines?: Medicine[];
}

/**
 * The backend stores a free-text `details` column; the frontend keeps the
 * structured { diagnosis, medicines } payload as JSON inside it (with a
 * plain-text fallback for hand-written entries).
 */
function parseDetails(raw: Raw): PrescriptionDetails {
  const details = str(raw.details);
  if (!details) return {};
  try {
    const parsed = JSON.parse(details) as PrescriptionDetails;
    if (parsed && typeof parsed === "object") {
      return {
        diagnosis: typeof parsed.diagnosis === "string" ? parsed.diagnosis : undefined,
        medicines: Array.isArray(parsed.medicines)
          ? parsed.medicines.filter(
              (m): m is Medicine =>
                !!m && typeof m === "object" && typeof m.name === "string",
            )
          : [],
      };
    }
  } catch {
    /* Plain-text details written outside this frontend. */
  }
  return { diagnosis: details, medicines: [] };
}

export function mapPrescription(raw: Raw): Prescription {
  const { diagnosis, medicines } = parseDetails(raw);
  return {
    id: docId(raw),
    appointmentId: str(raw.appointment),
    // Names are not populated by the list endpoints; panels fall back to
    // sensible labels ("CareSync specialist" / the signed-in patient).
    doctorName: str(raw.doctorName) || "CareSync specialist",
    patientName: str(raw.patientName) || "",
    diagnosis,
    medicines: medicines ?? [],
    advice: str(raw.medicationInstructions) || undefined,
    notes: str(raw.consultationNotes) || undefined,
    issuedAt: str(raw.issuedAt) || str(raw.createdAt),
  };
}

/** Extract diagnosis text for aggregate views (patient history). */
export function prescriptionDiagnosis(raw: Raw): string | undefined {
  return parseDetails(raw).diagnosis;
}
