import { z } from "zod";

const email = z
  .string()
  .trim()
  .min(1, "Введите email")
  .email("Похоже, в email опечатка")
  .max(254, "Слишком длинный email");

const password = z
  .string()
  .min(8, "Пароль должен быть не короче 8 символов")
  .max(72, "Пароль слишком длинный");

/** Метка поддомена: 3–63 символа, a-z/0-9/дефис, без дефиса по краям. */
export const subdomainSchema = z
  .string()
  .trim()
  .min(3, "Минимум 3 символа")
  .max(63, "Максимум 63 символа")
  .regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/, "Только строчные латинские буквы, цифры и дефис")
  .refine((value) => !value.includes("--"), "Без двух дефисов подряд");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Введите пароль"),
});

export const registerSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, "Как к вам обращаться?")
      .max(80, "Слишком длинное имя"),
    email,
    password,
    confirmPassword: z.string().min(1, "Повторите пароль"),
    // Необязательно: пусто -> поддомен подберётся автоматически
    subdomain: z
      .string()
      .trim()
      .transform((value) => value.toLowerCase())
      .pipe(z.union([z.literal(""), subdomainSchema])),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Пароли не совпадают",
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
