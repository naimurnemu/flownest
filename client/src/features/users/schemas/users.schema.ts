import { z } from "zod";

export const roleFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Role name must be at least 2 characters")
    .max(50, "Role name must be 50 characters or fewer"),
  description: z
    .string()
    .trim()
    .max(255, "Description must be 255 characters or fewer")
    .optional(),
});

export type RoleFormValues = z.infer<typeof roleFormSchema>;

export const createAdminUserFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must be 100 characters or fewer"),
  email: z.string().trim().email("Enter a valid email address"),
  roleName: z.string().trim().min(1, "Select a role"),
  password: z
    .string()
    .trim()
    .refine(
      (val) => val.length === 0 || val.length >= 8,
      "Custom password must be at least 8 characters (or leave blank to auto-generate)",
    )
    .optional(),
});

export type CreateAdminUserFormValues = z.infer<
  typeof createAdminUserFormSchema
>;
