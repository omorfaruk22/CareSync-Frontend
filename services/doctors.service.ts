import { api, ApiEnvelope, ApiError, type Paginated, type QueryParams } from "@/lib/api-client";
import { DEMO_DOCTORS } from "@/lib/demo-data";
import type { Doctor, Review, Slot } from "@/types";

/** Sorting options supported by the catalog. */
export type DoctorSort =
  | "rating"
  | "fee-asc"
  | "fee-desc"
  | "experience"
  | "name";

export interface DoctorQuery {
  search?: string;
  department?: string;
  minFee?: number;
  maxFee?: number;
  location?: string;
  sort?: DoctorSort;
  page?: number;
  limit?: number;
}

/** Map UI sort keys onto backend `sort` values. */
function backendSort(sort?: DoctorSort): string | undefined {
  switch (sort) {
    case "fee-asc":
      return "fee_asc";
    case "fee-desc":
      return "fee_desc";
    case "experience":
      return "experience";
    case "name":
      return "name";
    case "rating":
    default:
      return "rating";
  }
}

function matchesDemoFilters(doctor: Doctor, query: DoctorQuery): boolean {
  const term = query.search?.trim().toLowerCase();
  if (term) {
    const haystack = [
      doctor.name,
      doctor.specialty,
      doctor.department,
      doctor.city,
      doctor.location,
      doctor.clinic,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    const conditions = (doctor as unknown as { conditions?: string[] })
      .conditions;
    if (!haystack.includes(term) && !conditions?.join(" ").toLowerCase().includes(term)) {
      return false;
    }
  }
  if (query.department && doctor.departmentSlug !== query.department) return false;
  if (query.minFee && doctor.consultationFee < query.minFee) return false;
  if (query.maxFee && doctor.consultationFee > query.maxFee) return false;
  if (query.location) {
    const loc = query.location.toLowerCase();
    const where = `${doctor.city ?? ""} ${doctor.location ?? ""}`.toLowerCase();
    if (!where.includes(loc)) return false;
  }
  return true;
}

function demoDoctorList(query: DoctorQuery): Paginated<Doctor> {
  let rows = DEMO_DOCTORS.filter((d) => matchesDemoFilters(d, query));

  switch (query.sort) {
    case "fee-asc":
      rows = [...rows].sort((a, b) => a.consultationFee - b.consultationFee);
      break;
    case "fee-desc":
      rows = [...rows].sort((a, b) => b.consultationFee - a.consultationFee);
      break;
    case "name":
      rows = [...rows].sort((a, b) => a.name.localeCompare(b.name));
      break;
    case "experience":
      rows = [...rows].sort(
        (a, b) => (b.experienceYears ?? 0) - (a.experienceYears ?? 0),
      );
      break;
    default:
      rows = [...rows].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  }

  const page = Math.max(1, query.page ?? 1);
  const limit = query.limit ?? 9;
  const start = (page - 1) * limit;

  return {
    data: rows.slice(start, start + limit),
    meta: {
      page,
      limit,
      total: rows.length,
      totalPages: Math.max(1, Math.ceil(rows.length / limit)),
      demo: true,
    },
  };
}

/**
 * Doctor catalog with compound search/filter/sort + server-style pagination.
 * Falls back to clearly-labelled demo data only when the API is unreachable.
 */
export async function getDoctors(
  query: DoctorQuery = {},
): Promise<Paginated<Doctor>> {
  const params: QueryParams = {
    search: query.search,
    department: query.department,
    minFee: query.minFee,
    maxFee: query.maxFee,
    location: query.location,
    sort: backendSort(query.sort),
    page: query.page,
    limit: query.limit,
  };

  try {
    return await api.get<Paginated<Doctor>>("/doctors", { query: params });
  } catch (error) {
    if (error instanceof ApiError && error.isNetworkError) {
      return demoDoctorList(query);
    }
    throw error;
  }
}

/** Top-rated verified doctors for the homepage. */
export async function getFeaturedDoctors(limit = 6): Promise<Paginated<Doctor>> {
  try {
    return await api.get<Paginated<Doctor>>("/doctors/featured", {
      query: { limit },
    });
  } catch (error) {
    if (error instanceof ApiError && error.isNetworkError) {
      const rows = [...DEMO_DOCTORS]
        .filter((d) => d.isVerified)
        .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
        .slice(0, limit);
      return {
        data: rows,
        meta: { page: 1, limit, total: rows.length, totalPages: 1, demo: true },
      };
    }
    throw error;
  }
}

function demoDoctor(id: string): Doctor | undefined {
  return DEMO_DOCTORS.find((d) => d.id === id);
}

/** Single doctor profile. */
export async function getDoctor(id: string): Promise<ApiEnvelope<Doctor>> {
  try {
    return await api.get<ApiEnvelope<Doctor>>(`/doctors/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.isNetworkError) {
      const found = demoDoctor(id);
      if (found) return { data: found, demo: true };
      throw new ApiError(
        "This specialist could not be loaded because the CareSync backend is offline.",
        0,
      );
    }
    throw error;
  }
}

/** Available consultation slots for a doctor on a given date. */
export async function getDoctorSlots(
  doctorId: string,
  date: string,
): Promise<Paginated<Slot>> {
  return api.get<Paginated<Slot>>(`/doctors/${doctorId}/slots`, {
    query: { date },
  });
}

/** Clearly-labelled sample reviews shown only while the backend is offline. */
const DEMO_REVIEWS: Review[] = [
  {
    id: "demo-review-1",
    patientName: "Sadia Akter",
    rating: 5,
    comment:
      "The doctor listened carefully, explained everything in simple terms and shared a written plan after the visit.",
    createdAt: "2026-11-12",
  },
  {
    id: "demo-review-2",
    patientName: "Mehedi Hasan",
    rating: 4.5,
    comment:
      "Appointment started exactly on time. Prescription and notes were available in my dashboard the same evening.",
    createdAt: "2026-10-28",
  },
  {
    id: "demo-review-3",
    patientName: "Tasnim Rahman",
    rating: 5,
    comment:
      "Clear fee before booking, no waiting room queue. I could join the online consultation from my phone.",
    createdAt: "2026-10-05",
  },
];

/** Patient reviews for a specialist (sample fallback when API is offline). */
export async function getDoctorReviews(
  doctorId: string,
): Promise<ApiEnvelope<Review[]>> {
  try {
    return await api.get<ApiEnvelope<Review[]>>(`/doctors/${doctorId}/reviews`);
  } catch (error) {
    if (error instanceof ApiError && error.isNetworkError) {
      return { data: DEMO_REVIEWS, demo: true };
    }
    throw error;
  }
}
