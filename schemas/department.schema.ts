import { z } from "zod";

/**
 * Admin department create/edit (backend POST /admin/departments and
 * PATCH /admin/departments/:id — strict body `{ name, description?, active? }`).
 */
export const departmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Department name is required.")
    .max(100, "Name is too long."),
  description: z
    .string()
    .trim()
    .max(2000, "Description is too long.")
    .optional(),
  active: z.boolean(),
});

export type DepartmentFormValues = z.infer<typeof departmentSchema>;
