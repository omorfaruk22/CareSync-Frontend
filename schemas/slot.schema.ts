import { z } from "zod";

/** Consultation slot creation / editing (operator). */
export const slotSchema = z
  .object({
    date: z
      .string()
      .min(1, "Please choose a date.")
      .refine((value) => !Number.isNaN(new Date(value).getTime()), {
        message: "Invalid date.",
      }),
    startTime: z.string().min(1, "Start time is required."),
    endTime: z.string().min(1, "End time is required."),
    fee: z
      .number({ message: "Consultation fee is required." })
      .min(100, "Minimum consultation fee is ৳100.")
      .max(100000, "Fee looks too high."),
    mode: z.enum(["in-person", "online"], {
      message: "Choose In-Person or Online.",
    }),
  })
  .refine(
    (value) => value.endTime > value.startTime,
    { message: "End time must be after the start time.", path: ["endTime"] },
  );

export type SlotFormValues = z.infer<typeof slotSchema>;
