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
