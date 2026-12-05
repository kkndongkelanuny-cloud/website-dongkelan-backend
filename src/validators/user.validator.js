const { z } = require('zod');

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Password saat ini wajib diisi.'),
    newPassword: z
      .string()
      .min(8, 'Password baru minimal 8 karakter.')
      .max(100, 'Password baru maksimal 100 karakter.'),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'Password baru tidak boleh sama dengan password saat ini.',
    path: ['newPassword'],
  });

const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username minimal 3 karakter.')
    .max(50, 'Username maksimal 50 karakter.')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.'),
  name: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter.')
    .max(150, 'Nama lengkap maksimal 150 karakter.'),
  email: z.string().trim().email('Format email tidak valid.').optional().nullable().or(z.literal('')),
  password: z
    .string()
    .min(8, 'Password minimal 8 karakter.')
    .max(100, 'Password maksimal 100 karakter.'),
  role: z.enum(['SUPERADMIN', 'EDITOR']).optional().default('EDITOR'),
});

const updateUserSchema = z
  .object({
    name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(150).optional(),
    email: z.string().trim().email('Format email tidak valid.').optional().nullable().or(z.literal('')),
    role: z.enum(['SUPERADMIN', 'EDITOR']).optional(),
    is_active: z.boolean().optional(),
    password: z.string().min(8, 'Password baru minimal 8 karakter.').max(100).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus dikirim untuk memperbarui akun.',
  });

module.exports = {
  changePasswordSchema,
  createUserSchema,
  updateUserSchema,
};
