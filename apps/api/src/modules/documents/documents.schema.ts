import { z } from "zod";

export const documentIdParamSchema = z.object({
  id: z.string().uuid("Invalid document ID."),
});

export const listDocumentsQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  sortBy: z.enum(["name", "uploadedAt", "sizeBytes", "status"]).default("uploadedAt"),
  sortDir: z.enum(["asc", "desc"]).default("desc"),
});

export const renameDocumentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Document name is required.")
    .max(200, "Document name must be at most 200 characters."),
});

export type DocumentIdParam = z.infer<typeof documentIdParamSchema>;
export type ListDocumentsQuery = z.infer<typeof listDocumentsQuerySchema>;
export type RenameDocumentInput = z.infer<typeof renameDocumentSchema>;
