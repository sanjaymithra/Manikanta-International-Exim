import { z } from 'zod';
import { site } from '@/content/site';

z.config({ jitless: true });

export function stripUnsafeMarkup(value: string, preserveNewlines = false): string {
  const withoutTags = value.replace(/<[^>]*>/g, '');
  let cleaned = '';
  for (const ch of withoutTags) {
    const code = ch.charCodeAt(0);
    if (code === 127 || code < 32) {
      if (preserveNewlines && code === 10) cleaned += '\n';
      else if (!preserveNewlines && code >= 9 && code <= 13) cleaned += ' ';
      continue;
    }
    cleaned += ch;
  }
  return cleaned.trim();
}

const allowedNames = new Set<string>(site.productList.map((product) => product.name));

export const EnquiryPayloadSchema = z.object({
  company: z
    .string()
    .transform((v) => stripUnsafeMarkup(v))
    .pipe(z.string().min(2, 'Enter a company name (2–120 characters).').max(120, 'Company name cannot exceed 120 characters.')),
  country: z
    .string()
    .transform((v) => stripUnsafeMarkup(v))
    .pipe(
      z
        .string()
        .min(2, 'Enter a country or region.')
        .max(80, 'Country name cannot exceed 80 characters.')
        .regex(/^[A-Za-z0-9\s.,'()-]+$/, 'Country may contain only letters, spaces, and standard punctuation.'),
    ),
  email: z
    .string()
    .optional()
    .default('')
    .transform((v) => stripUnsafeMarkup(v))
    .pipe(
      z
        .string()
        .max(160, 'Email cannot exceed 160 characters.')
        .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Enter a valid email address.'),
    ),
  phone: z
    .string()
    .optional()
    .default('')
    .transform((v) => stripUnsafeMarkup(v))
    .pipe(
      z
        .string()
        .max(32, 'Phone number cannot exceed 32 characters.')
        .refine((v) => !v || /^\+?[0-9\s()-]{6,24}$/.test(v), 'Enter a valid phone number with country code.'),
    ),
  products: z
    .array(z.string())
    .min(1, 'Select at least one product.')
    .max(12, 'Select up to 12 products.')
    .refine((items) => items.every((item) => allowedNames.has(item)), 'One or more selected products are invalid.'),
  quantity: z
    .string()
    .transform((v) => stripUnsafeMarkup(v))
    .pipe(z.string().min(1, 'Enter an estimated quantity and unit.').max(80, 'Quantity cannot exceed 80 characters.')),
  message: z
    .string()
    .optional()
    .default('')
    .transform((v) => stripUnsafeMarkup(v, true))
    .pipe(z.string().max(1500, 'Message cannot exceed 1,500 characters.')),
  turnstileResponse: z.string().max(2048).optional(),
  website: z.string().max(0, 'Automated submission rejected.').optional().default(''),
});

export type EnquiryFormValues = z.input<typeof EnquiryPayloadSchema>;
export type ValidatedEnquiryPayload = z.output<typeof EnquiryPayloadSchema>;

export const EnquiryResponseSchema = z.object({
  ok: z.boolean(),
  referenceId: z.string().max(64).optional(),
  message: z.string().max(240).optional(),
});
