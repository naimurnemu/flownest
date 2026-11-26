import { z } from "zod";

export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters")
    .max(150, "Title must be 150 characters or fewer"),
  description: z.string().trim().optional(),
  feature: z
    .string()
    .trim()
    .max(100, "Feature must be 100 characters or fewer")
    .optional(),
  labelsInput: z.string().optional(),
  status: z.enum(["TODO", "IN_PROGRESS", "REVIEW", "DONE", "CANCELLED"]),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
  assigneeValue: z.string(),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;
