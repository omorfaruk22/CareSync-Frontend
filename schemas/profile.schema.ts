import { z } from "zod";

/** Profile settings form validation. */
export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters).")
    .max(80, "Name is too long."),
  phone: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === "" || /^[+\d][\d\s()-]{6,18}$/.test(value),
      "Please enter a valid phone number (e.g. +8801712345678).",
    ),
  bio: z
    .string()
    .trim()
    .max(500, "Bio must be 500 characters or fewer.")
    .optional(),
  avatar: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === "" ||
        value.startsWith("/") ||
        z.string().url().safeParse(value).success,
      "Please enter a valid image URL.",
    ),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;
