const { z } = require('zod');

const updateHomeSettingSchema = z
  .object({
    hero_title: z.string().trim().min(3).max(255).optional(),
    hero_description: z.string().trim().min(5).optional(),
    hero_image_id: z.string().uuid('Format hero_image_id tidak valid.').optional().nullable(),
    about_title: z.string().trim().min(3).max(255).optional(),
    about_description: z.string().trim().min(10).optional(),
    about_image_id: z.string().uuid('Format about_image_id tidak valid.').optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus dikirim.',
  });

const updateContactSchema = z
  .object({
    address: z.string().trim().min(5, 'Alamat minimal 5 karakter.').optional(),
    phone: z.string().trim().max(50).optional().nullable(),
    email: z.string().trim().email('Format email tidak valid.').optional().nullable().or(z.literal('')),
    extra_info: z.string().trim().optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus dikirim.',
  });

const createProfileSchema = z.object({
  title: z.string().trim().min(2, 'Judul profil minimal 2 karakter.').max(255),
  slug: z.string().trim().max(255).optional(),
  content: z.string().trim().min(10, 'Isi profil minimal 10 karakter.'),
  image_id: z.string().uuid('Format image_id tidak valid.').optional().nullable(),
  sort_order: z.coerce.number().int().min(0).optional().default(0),
  is_published: z.boolean().optional().default(true),
});

const updateProfileSchema = z
  .object({
    title: z.string().trim().min(2).max(255).optional(),
    content: z.string().trim().min(10).optional(),
    image_id: z.string().uuid('Format image_id tidak valid.').optional().nullable(),
    sort_order: z.coerce.number().int().min(0).optional(),
    is_published: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus dikirim.',
  });

const updateMapSchema = z
  .object({
    title: z.string().trim().min(3).max(255).optional(),
    description: z.string().trim().optional().nullable(),
    image_id: z.string().uuid('Format image_id tidak valid.').optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus dikirim.',
  });

const createMapLocationSchema = z.object({
  name: z.string().trim().min(2, 'Nama lokasi minimal 2 karakter.').max(255),
  location_type: z.string().trim().min(2, 'Kategori lokasi wajib diisi.').max(100),
  description: z.string().trim().optional().nullable(),
  latitude: z.coerce.number().min(-90, 'Latitude minimal -90.').max(90, 'Latitude maksimal 90.'),
  longitude: z.coerce.number().min(-180, 'Longitude minimal -180.').max(180, 'Longitude maksimal 180.'),
  media_id: z.string().uuid('Format media_id tidak valid.').optional().nullable(),
  is_active: z.boolean().optional().default(true),
});

const updateMapLocationSchema = z
  .object({
    name: z.string().trim().min(2).max(255).optional(),
    location_type: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().optional().nullable(),
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
    media_id: z.string().uuid('Format media_id tidak valid.').optional().nullable(),
    is_active: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus dikirim.',
  });

module.exports = {
  updateHomeSettingSchema,
  updateContactSchema,
  createProfileSchema,
  updateProfileSchema,
  updateMapSchema,
  createMapLocationSchema,
  updateMapLocationSchema,
};
