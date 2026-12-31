import { z } from "zod";

export const ebookFormSchema = z
  .object({
    id: z.string().uuid(),
    title: z.string().trim().min(1).max(160),
    author: z.string().trim().max(160),
    description: z.string().trim().max(5000),
    learningOutcomes: z.array(z.string().trim().min(1).max(300)).max(20),
    categoryId: z.string().uuid().or(z.literal("")),
    accessLevel: z.enum(["free", "restricted"]),
    priceRupees: z.coerce.number().int().min(0).max(1000000).transform((rupees) => rupees * 100),
    published: z.boolean(),
    filePath: z.string().trim().max(512),
    coverPath: z.string().trim().max(512),
    removeCover: z.boolean(),
  })
  .refine((value) => value.accessLevel !== "restricted" || value.priceRupees > 0, {
    message: "Restricted ebooks must have a price greater than zero.",
    path: ["priceRupees"],
  })
  .refine((value) => value.accessLevel !== "free" || value.priceRupees === 0, {
    message: "Free ebooks must have a price of zero.",
    path: ["priceRupees"],
  });

export const categoryFormSchema = z.object({
  id: z.string().uuid().or(z.literal("")),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(2000),
  parentId: z.string().uuid().or(z.literal("")),
});

export type EbookActionState = {
  error?: string;
  message?: string;
  fieldErrors?: Partial<Record<
    "title" | "author" | "description" | "learningOutcomes" | "categoryId" |
    "accessLevel" | "priceRupees" | "file",
    string
  >>;
};

export function slugFromName(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
