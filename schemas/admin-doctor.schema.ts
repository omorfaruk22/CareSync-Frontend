import { z } from "zod";

/**
 * Admin doctor profile create/edit form (backend POST /admin/doctors and
 * PATCH /admin/doctors/:id — strict `doctorProfileSchema` + operatorId on
 * create). Qualifications and license documents are entered as one item
 * per line (qualifications also accept commas) and split on submit.
 */
export const adminDoctorSchema = z
  .object({
    professionalName: z.string().trim().min(1, "Professional name is required.").max(120, "Name is too long."),
    department: z.string().min(1, "Choose a department."),
    qualifications: z
      .string()
      .trim()
      .min(1, "Add at least one qualification.")
      .max(4000, "Qualifications are too long."),
    registrationNumber: z
      .string()
      .trim()
      .min(1, "Registration number is required.")
      .max(100, "Registration number is too long."),
    // Optional everywhere: on EDIT a blank field keeps the stored
    // documents (the list endpoint never returns them); on CREATE a blank
    // field omits the key entirely. Non-empty values are still validated
    // as one http(s) URL per line below.
    licenseDocuments: z
      .string()
      .max(8000, "Too many document URLs.")
      .optional(),
    location: z.string().trim().min(1, "Location is required.").max(200, "Location is too long."),
    consultationFee: z.string().trim().min(1, "Consultation fee is required."),
    biography: z.string().max(5000, "Biography is too long.").optional(),
    experience: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    const fee = Number(values.consultationFee);
    if (!Number.isFinite(fee) || fee < 0 || fee > 10_000_000) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["consultationFee"],
        message: "Enter a fee between 0 and 10,000,000.",
      });
    }

    const experience = values.experience?.trim();
    if (experience) {
      const years = Number(experience);
      if (!Number.isInteger(years) || years < 0 || years > 100) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["experience"],
          message: "Experience must be a whole number of years (0–100).",
        });
      }
    }

    const qualifications = splitQualifications(values.qualifications);
    if (qualifications.length > 20) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["qualifications"],
        message: "At most 20 qualifications.",
      });
    }
    if (qualifications.some((item) => item.length > 200)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["qualifications"],
        message: "Each qualification must be 200 characters or fewer.",
      });
    }

    const urls = splitLines(values.licenseDocuments ?? "");
    if (urls.length > 20) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["licenseDocuments"],
        message: "At most 20 document URLs.",
      });
    }
    urls.forEach((url, index) => {
      if (!isHttpUrl(url)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["licenseDocuments"],
          message: `Line ${index + 1} is not a valid http(s) URL.`,
        });
      }
    });
  });

export type AdminDoctorFormValues = z.infer<typeof adminDoctorSchema>;

/** One qualification per line (commas also accepted). */
export function splitQualifications(text: string): string[] {
  return text
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/** One URL per line. */
export function splitLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
