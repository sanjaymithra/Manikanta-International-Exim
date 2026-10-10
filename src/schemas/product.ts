import { z } from 'zod';

z.config({ jitless: true });

export const ProductSchema = z.object({
  code: z.string().min(1).max(24),
  name: z.string().min(1).max(120),
  category: z.string().min(1).max(80),
  image: z.string().min(1).max(256),
  featured: z.boolean().optional(),
  sourcing: z.string().max(160).optional(),
  port: z.string().max(120).optional(),
  fcl: z.array(z.string().max(40)).optional(),
});

export const ProductListSchema = z.array(ProductSchema);

export type Product = z.infer<typeof ProductSchema>;
