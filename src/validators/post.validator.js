const { z } = require('zod');

const MVP_POST_STATUSES = ['DRAFT', 'PUBLISHED'];

const createPostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Judul berita minimal 3 karakter.')
    .max(255, 'Judul berita maksimal 255 karakter.'),
  excerpt: z.string().trim().max(500, 'Ringkasan maksimal 500 karakter.').optional().nullable(),
  content: z.string().trim().min(10, 'Isi berita minimal 10 karakter.'),
  thumbnail_id: z.string().uuid('Format thumbnail_id tidak valid.').optional().nullable(),
  status: z.enum(MVP_POST_STATUSES).optional().default('DRAFT'),
});

const updatePostSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Judul berita minimal 3 karakter.')
      .max(255, 'Judul berita maksimal 255 karakter.')
      .optional(),
    excerpt: z.string().trim().max(500, 'Ringkasan maksimal 500 karakter.').optional().nullable(),
    content: z.string().trim().min(10, 'Isi berita minimal 10 karakter.').optional(),
    thumbnail_id: z.string().uuid('Format thumbnail_id tidak valid.').optional().nullable(),
    status: z.enum(MVP_POST_STATUSES).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus dikirim untuk memperbarui berita.',
  });

module.exports = {
  createPostSchema,
  updatePostSchema,
};
