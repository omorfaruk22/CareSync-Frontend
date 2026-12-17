import { z } from "zod";

/** Digital prescription issued by an operator/specialist. */
export const medicineSchema = z.object({
  name: z.string().trim().min(2, "Medicine name is required."),
  dosage: z.string().trim().min(1, "Dosage is required (e.g. 500mg)."),
  frequency: z.string().trim().min(1, "Frequency is required (e.g. twice daily)."),
  duration: z.string().trim().min(1, "Duration is required (e.g. 5 days)."),
  instructions: z.string().trim().optional(),
});

export const prescriptionSchema = z.object({
  diagnosis: z
    .string()
    .trim()
    .min(3, "Add a short diagnosis / working impression."),
  medicines: z
    .array(medicineSchema)
    .min(1, "Add at least one medicine.")
    .max(20, "Too many medicines."),
  advice: z.string().trim().max(1000, "Advice is too long.").optional(),
  notes: z
    .string()
    .trim()
    .max(2000, "Consultation notes are too long.")
    .optional(),
});

export type PrescriptionFormValues = z.infer<typeof prescriptionSchema>;
