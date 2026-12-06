import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const pageSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
});

const docsCollection = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/docs' }),
  schema: pageSchema,
});

const foundationsCollection = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/foundations' }),
  schema: pageSchema,
});

const patternsCollection = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/patterns' }),
  schema: pageSchema,
});

export const collections = {
  whatsNew: defineCollection({
    loader: glob({ pattern: '**/*.md', base: './src/content/whats-new' }),
    schema: z.object({
      title: z.string(),
      date: z.coerce.date(),
      preview: z.boolean().default(false),
      stats: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
      highlights: z
        .array(
          z.object({
            title: z.string(),
            text: z.string(),
            href: z.string(),
            icon: z.enum(['foundations', 'components', 'patterns', 'blocks']),
          }),
        )
        .default([]),
      links: z
        .array(
          z.object({
            label: z.string(),
            href: z.string().url(),
            kind: z.enum(['figma', 'code']).default('code'),
          }),
        )
        .default([]),
      contributors: z
        .array(
          z.object({
            name: z.string().trim().min(1),
            avatar: z.string().optional(),
          }),
        )
        .default([]),
      contributorScope: z.enum(['project', 'code']).default('project'),
      changeCount: z.number().int().nonnegative().optional(),
    }),
  }),
  docs: docsCollection,
  foundations: foundationsCollection,
  patterns: patternsCollection,
  guides: defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/guides' }),
    schema: pageSchema,
  }),
};
