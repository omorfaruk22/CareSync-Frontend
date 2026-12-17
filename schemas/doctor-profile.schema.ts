import { z } from "zod";

/**
 * Doctor application / profile (backend POST /doctors, PATCH /doctors/me).
 * Qualifications are entered one-per-line and sent as a string array;
 * licence documents are HTTPS URLs (e.g. uploaded to ImgBB first).
 */
export const doctorProfileSchema = z.object({
  professionalName: z
    .string()
    .trim()
    .min(2, "Enter the specialist's professional name.")
    .max(120, "Name is too long."),
  department: z.string().min(1, "Choose a department."),
  qualifications: z
    .string()
    .trim()
    .min(1, "Add at least one qualification (one per line).")
    .max(4000, "Qualifications are too long."),
  registrationNumber: z
    .string()
    .trim()
    .min(1, "Medical registration number is required.")
    .max(100, "Registration number is too long."),
  // Wrapped in objects: react-hook-form's useFieldArray only types
  // arrays whose elements are objects (never primitives).
  licenseDocuments: z
    .array(
      z.object({
        url: z
          .string()
          .trim()
          .url("Enter a valid https:// URL.")
          .refine((value) => /^https?:\/\//.test(value), {
            message: "Licence links must start with http(s)://.",
          }),
      }),
    )
    .min(1, "Add at least one licence document link.")
    .max(20, "At most 20 licence documents."),
  location: z
    .string()
    .trim()
    .min(1, "City / area is required.")
    .max(200, "Location is too long."),
  consultationFee: z
    .number({ message: "Consultation fee is required." })
    .min(0, "Fee cannot be negative.")
    .max(10000000, "Fee looks too high."),
  biography: z
    .string()
    .trim()
    .max(5000, "Biography is too long.")
    .optional(),
  experience: z
    .number({ message: "Enter years of experience." })
    .min(0, "Cannot be negative.")
    .max(100, "That looks unrealistic.")
    .optional(),
});

export type DoctorProfileFormValues = z.infer<typeof doctorProfileSchema>;

/** Split a one-per-line textarea into the backend's string array. */
export function qualificationsToLines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}
