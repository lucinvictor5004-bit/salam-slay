import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().trim().email("Введите корректный email").max(160),
  password: z.string().min(6, "Пароль должен быть не короче 6 символов").max(128),
  displayName: z.string().trim().min(2, "Имя должно быть от 2 символов").max(60),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Введите корректный email"),
  password: z.string().min(1, "Введите пароль"),
});

export const voteSchema = z.object({
  nominationId: z.string().min(1),
  nomineeId: z.string().min(1),
});

export const adminLoginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

export const nominationCreateSchema = z.object({
  title: z.string().trim().min(1, "Введите название").max(120),
  slug: z
    .string()
    .trim()
    .min(1, "Введите slug")
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug может содержать только a-z, 0-9 и дефис"),
  description: z.string().max(1000).optional().default(""),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  coverImage: z.string().max(500).nullable().optional().default(null),
});

export const nominationUpdateSchema = nominationCreateSchema.partial();

export const nomineeCreateSchema = z.object({
  nominationId: z.string().min(1),
  name: z.string().trim().min(1, "Введите название или имя").max(120),
  description: z.string().max(500).optional().default(""),
  mediaType: z.enum(["person", "track", "video"]).optional().default("person"),
  image: z.string().max(500).optional().default(""),
  cutoutImage: z.string().max(500).nullable().optional().default(null),
  walkWebmUrl: z.string().max(500).nullable().optional().default(null),
  clapWebmUrl: z.string().max(500).nullable().optional().default(null),
  videoUrl: z.string().max(500).nullable().optional().default(null),
  audioUrl: z.string().max(500).nullable().optional().default(null),
  link: z.string().max(500).nullable().optional().default(null),
});

export const nomineeUpdateSchema = nomineeCreateSchema.omit({ nominationId: true }).partial();

export const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

export const settingsUpdateSchema = z.object({
  votingOpen: z.boolean().optional(),
  votingEndsAt: z.string().nullable().optional(),
  ceremonyDateLabel: z.string().trim().max(60).optional(),
  heroMediaUrl: z.string().max(500).nullable().optional(),
  heroMediaType: z.enum(["image", "video"]).optional(),
  footerImageUrl: z.string().max(500).nullable().optional(),
  showPercentagesInCeremony: z.boolean().optional(),
});
