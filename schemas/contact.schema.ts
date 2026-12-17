import { z } from "zod";

/** Contact / support ticket form validation. */
export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters)."),
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Please enter a valid email address."),
  subject: z
    .string()
    .trim()
    .min(3, "Please add a short subject (at least 3 characters).")
    .max(120, "Subject is too long."),
  message: z
    .string()
    .trim()
    .min(10, "Please describe your issue in at least 10 characters.")
    .max(2000, "Message is too long (max 2000 characters)."),
});

export type ContactFormValues = z.infer<typeof contactSchema>;
