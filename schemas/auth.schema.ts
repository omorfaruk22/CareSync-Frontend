import { z } from "zod";

/** Registration password rules from the assignment spec. */
export const PASSWORD_MIN_LENGTH = 6;
export const hasUppercase = (value: string) => /[A-Z]/.test(value);
export const hasLowercase = (value: string) => /[a-z]/.test(value);
export const hasMinLength = (value: string) =>
  value.length >= PASSWORD_MIN_LENGTH;

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

const optionalImageUrl = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === "" ||
      z.string().url().safeParse(value).success ||
      value.startsWith("/"),
    "Please enter a valid image URL (https://…).",
  );

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters).")
    .max(80, "Name is too long."),
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Please enter a valid email address."),
  password: z
    .string()
    .min(1, "Password is required.")
    .refine(
      hasMinLength,
      `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`,
    )
    .refine(hasUppercase, "Password must contain at least one uppercase letter.")
    .refine(hasLowercase, "Password must contain at least one lowercase letter."),
  role: z.enum(["user", "operator"], {
    message: "Please choose Patient or Doctor/Operator.",
  }),
  profileImage: optionalImageUrl,
});

export type RegisterFormValues = z.infer<typeof registerSchema>;
