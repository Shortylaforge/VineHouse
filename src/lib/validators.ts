import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().trim().email("Bitte eine gültige E-Mail-Adresse eingeben."),
  name: z
    .string()
    .trim()
    .min(2, "Anzeigename muss mindestens 2 Zeichen haben.")
    .max(60, "Anzeigename darf maximal 60 Zeichen haben."),
  password: z
    .string()
    .min(8, "Passwort muss mindestens 8 Zeichen lang sein.")
    .max(128, "Passwort ist zu lang."),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Bitte eine gültige E-Mail-Adresse eingeben."),
  password: z.string().min(1, "Bitte ein Passwort eingeben."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Bitte eine gültige E-Mail-Adresse eingeben."),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, "Ungültiger Reset-Token."),
  password: z
    .string()
    .min(8, "Neues Passwort muss mindestens 8 Zeichen lang sein.")
    .max(128),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  theme: z.enum(["light", "dark", "system"]).optional(),
  avatarUrl: z
    .string()
    .max(500_000, "Avatar-Bild ist zu groß (max. ca. 350 KB).")
    .nullable()
    .optional(),
  onboarded: z.boolean().optional(),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Aktuelles Passwort erforderlich."),
  newPassword: z
    .string()
    .min(8, "Neues Passwort muss mindestens 8 Zeichen lang sein.")
    .max(128),
});

export const corkItemCreateSchema = z.object({
  winery: z.string().trim().min(1, "Weingut/Bezeichnung ist erforderlich.").max(100),
  vintage: z
    .number()
    .int()
    .min(1900)
    .max(2100)
    .nullable()
    .optional(),
  quantity: z.number().int().min(1, "Mindestens 1 Korken.").max(10000),
  variant: z.enum(["natural", "dark", "aged"]).default("natural"),
  notes: z.string().trim().max(300).nullable().optional(),
});

export const corkItemUpdateSchema = corkItemCreateSchema.partial();

export const adminUserUpdateSchema = z.object({
  role: z.enum(["user", "admin"]).optional(),
  isActive: z.boolean().optional(),
});
