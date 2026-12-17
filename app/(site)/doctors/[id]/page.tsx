import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DoctorDetails } from "@/components/doctors/DoctorDetails";
import { api, ApiEnvelope, ApiError } from "@/lib/api-client";
import type { Doctor } from "@/types";

interface DoctorPageProps {
  params: Promise<{ id: string }>;
}

async function fetchDoctorForMetadata(id: string): Promise<Doctor | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await api.get<ApiEnvelope<Doctor>>(`/doctors/${id}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    return res.data ?? null;
  } catch {
    // Metadata must never break the page (backend offline, unknown id, …).
    return null;
  }
}

export async function generateMetadata({
  params,
}: DoctorPageProps): Promise<Metadata> {
  const { id } = await params;
  const doctor = await fetchDoctorForMetadata(id);

  if (!doctor) {
    return {
      title: "Specialist profile",
      description: "View the specialist's profile, fees and available slots.",
    };
  }

  return {
    title: `${doctor.name} — ${doctor.specialty}`,
    description: `${doctor.name} (${doctor.specialty}) at ${doctor.clinic ?? "CareSync"}. Consultation fee ৳${doctor.consultationFee}. Book in-person or online slots on CareSync.`,
    alternates: { canonical: `/doctors/${id}` },
  };
}

/** Dynamic specialist details page. */
export default async function DoctorPage({ params }: DoctorPageProps) {
  const { id } = await params;
  if (!id) notFound();
  return <DoctorDetails id={id} />;
}
