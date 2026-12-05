const prisma = require('../config/prisma');
const { slugify } = require('../utils/slug');
const {
  updateHomeSettingSchema,
  updateContactSchema,
  createProfileSchema,
  updateProfileSchema,
  updateMapSchema,
  createMapLocationSchema,
  updateMapLocationSchema,
} = require('../validators/content.validator');

async function generateUniqueProfileSlug(sourceText, excludeId = null) {
  const baseSlug = slugify(sourceText) || `profil-${Date.now()}`;
  let candidate = baseSlug;
  let counter = 2;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const existing = await prisma.profile.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || (excludeId && existing.id === excludeId)) {
      return candidate;
    }
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
}

async function ensureMediaExists(mediaId) {
  if (!mediaId) return true;
  const found = await prisma.media.findUnique({ where: { id: mediaId }, select: { id: true } });
  return Boolean(found);
}

async function logAudit(userId, action, entityType, entityId, details) {
  try {
    await prisma.auditLog.create({
      data: {
        user_id: userId,
        action,
        entity_type: entityType,
        entity_id: String(entityId),
        details,
      },
    });
  } catch (err) {
    console.error(`[AuditLog] Gagal mencatat ${action}:`, err.message);
  }
}

// ==========================================
// 1. HOME SETTINGS (Singleton ID = 1)
// ==========================================

async function getPublicHome(req, res, next) {
  try {
    const home = await prisma.homeSetting.findUnique({
      where: { id: 1 },
      include: {
        hero_image: { select: { id: true, url: true, file_name: true } },
        about_image: { select: { id: true, url: true, file_name: true } },
      },
    });
    return res.json({ success: true, data: home });
  } catch (err) {
    next(err);
  }
}

async function updateHome(req, res, next) {
  try {
    const parsed = updateHomeSettingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Data pengaturan beranda tidak valid.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const data = parsed.data;
    if (data.hero_image_id && !(await ensureMediaExists(data.hero_image_id))) {
      return res.status(400).json({ success: false, message: 'hero_image_id tidak ditemukan.' });
    }
    if (data.about_image_id && !(await ensureMediaExists(data.about_image_id))) {
      return res.status(400).json({ success: false, message: 'about_image_id tidak ditemukan.' });
    }

    const updated = await prisma.homeSetting.update({
      where: { id: 1 },
      data: {
        ...data,
        updated_by: req.user.id,
      },
      include: {
        hero_image: { select: { id: true, url: true, file_name: true } },
        about_image: { select: { id: true, url: true, file_name: true } },
      },
    });

    await logAudit(req.user.id, 'UPDATE_HOME_SETTINGS', 'HOME_SETTING', 1, {
      fields: Object.keys(data),
    });

    return res.json({
      success: true,
      message: 'Pengaturan beranda berhasil diperbarui.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 2. CONTACTS (Singleton ID = 1)
// ==========================================

async function getPublicContact(req, res, next) {
  try {
    const contact = await prisma.contact.findUnique({ where: { id: 1 } });
    return res.json({ success: true, data: contact });
  } catch (err) {
    next(err);
  }
}

async function updateContact(req, res, next) {
  try {
    const parsed = updateContactSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Data kontak tidak valid.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const data = { ...parsed.data };
    if (data.email === '') data.email = null;

    const updated = await prisma.contact.update({
      where: { id: 1 },
      data,
    });

    await logAudit(req.user.id, 'UPDATE_CONTACT', 'CONTACT', 1, { fields: Object.keys(data) });

    return res.json({
      success: true,
      message: 'Informasi kontak berhasil diperbarui.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 3. PROFILES (Sejarah, Potensi, LPM, Karang Taruna)
// ==========================================

async function listPublicProfiles(req, res, next) {
  try {
    const profiles = await prisma.profile.findMany({
      where: { is_published: true },
      orderBy: [{ sort_order: 'asc' }, { created_at: 'asc' }],
      include: {
        image: { select: { id: true, url: true, file_name: true } },
      },
    });
    return res.json({ success: true, data: profiles });
  } catch (err) {
    next(err);
  }
}

async function getPublicProfileBySlug(req, res, next) {
  try {
    const profile = await prisma.profile.findFirst({
      where: { slug: req.params.slug, is_published: true },
      include: {
        image: { select: { id: true, url: true, file_name: true } },
      },
    });

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Halaman profil tidak ditemukan.' });
    }
    return res.json({ success: true, data: profile });
  } catch (err) {
    next(err);
  }
}

async function listAdminProfiles(req, res, next) {
  try {
    const profiles = await prisma.profile.findMany({
      orderBy: [{ sort_order: 'asc' }, { created_at: 'asc' }],
      include: {
        image: { select: { id: true, url: true, file_name: true } },
      },
    });
    return res.json({ success: true, data: profiles });
  } catch (err) {
    next(err);
  }
}

async function createProfile(req, res, next) {
  try {
    const parsed = createProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Data profil tidak valid.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const { title, slug, content, image_id, sort_order, is_published } = parsed.data;
    if (image_id && !(await ensureMediaExists(image_id))) {
      return res.status(400).json({ success: false, message: 'image_id tidak ditemukan.' });
    }

    const uniqueSlug = await generateUniqueProfileSlug(slug || title);
    const created = await prisma.profile.create({
      data: {
        title,
        slug: uniqueSlug,
        content,
        image_id: image_id || null,
        sort_order,
        is_published,
        created_by: req.user.id,
        updated_by: req.user.id,
      },
      include: {
        image: { select: { id: true, url: true, file_name: true } },
      },
    });

    await logAudit(req.user.id, 'CREATE_PROFILE', 'PROFILE', created.id, {
      title: created.title,
      slug: created.slug,
    });

    return res.status(201).json({
      success: true,
      message: 'Halaman profil berhasil dibuat.',
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const { id } = req.params;
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Data pembaruan profil tidak valid.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const existing = await prisma.profile.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Halaman profil tidak ditemukan.' });
    }

    if (parsed.data.image_id && !(await ensureMediaExists(parsed.data.image_id))) {
      return res.status(400).json({ success: false, message: 'image_id tidak ditemukan.' });
    }

    const updated = await prisma.profile.update({
      where: { id },
      data: {
        ...parsed.data,
        updated_by: req.user.id,
      },
      include: {
        image: { select: { id: true, url: true, file_name: true } },
      },
    });

    await logAudit(req.user.id, 'UPDATE_PROFILE', 'PROFILE', updated.id, {
      title: updated.title,
    });

    return res.json({
      success: true,
      message: 'Halaman profil berhasil diperbarui.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteProfile(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await prisma.profile.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Halaman profil tidak ditemukan.' });
    }

    await prisma.profile.delete({ where: { id } });
    await logAudit(req.user.id, 'DELETE_PROFILE', 'PROFILE', id, { title: existing.title });

    return res.json({ success: true, message: 'Halaman profil berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 4. MAPS (Singleton ID = 1) & MAP LOCATIONS
// ==========================================

async function getPublicMap(req, res, next) {
  try {
    const map = await prisma.map.findUnique({
      where: { id: 1 },
      include: {
        image: { select: { id: true, url: true, file_name: true } },
        locations: {
          where: { is_active: true },
          orderBy: { created_at: 'asc' },
          include: {
            media: { select: { id: true, url: true, file_name: true } },
          },
        },
      },
    });
    return res.json({ success: true, data: map });
  } catch (err) {
    next(err);
  }
}

async function updateMap(req, res, next) {
  try {
    const parsed = updateMapSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Data peta tidak valid.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    if (parsed.data.image_id && !(await ensureMediaExists(parsed.data.image_id))) {
      return res.status(400).json({ success: false, message: 'image_id tidak ditemukan.' });
    }

    const updated = await prisma.map.update({
      where: { id: 1 },
      data: {
        ...parsed.data,
        updated_by: req.user.id,
      },
      include: {
        image: { select: { id: true, url: true, file_name: true } },
      },
    });

    await logAudit(req.user.id, 'UPDATE_MAP', 'MAP', 1, { fields: Object.keys(parsed.data) });

    return res.json({
      success: true,
      message: 'Informasi peta berhasil diperbarui.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function listAdminLocations(req, res, next) {
  try {
    const locations = await prisma.mapLocation.findMany({
      where: { map_id: 1 },
      orderBy: { created_at: 'asc' },
      include: {
        media: { select: { id: true, url: true, file_name: true } },
      },
    });
    return res.json({ success: true, data: locations });
  } catch (err) {
    next(err);
  }
}

async function createLocation(req, res, next) {
  try {
    const parsed = createMapLocationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Data titik lokasi tidak valid.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const { name, location_type, description, latitude, longitude, media_id, is_active } = parsed.data;
    if (media_id && !(await ensureMediaExists(media_id))) {
      return res.status(400).json({ success: false, message: 'media_id tidak ditemukan.' });
    }

    const created = await prisma.mapLocation.create({
      data: {
        map_id: 1,
        name,
        location_type,
        description: description || null,
        latitude,
        longitude,
        media_id: media_id || null,
        is_active,
        created_by: req.user.id,
        updated_by: req.user.id,
      },
      include: {
        media: { select: { id: true, url: true, file_name: true } },
      },
    });

    await logAudit(req.user.id, 'CREATE_MAP_LOCATION', 'MAP_LOCATION', created.id, {
      name: created.name,
      location_type: created.location_type,
    });

    return res.status(201).json({
      success: true,
      message: 'Titik lokasi berhasil ditambahkan.',
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

async function updateLocation(req, res, next) {
  try {
    const { id } = req.params;
    const parsed = updateMapLocationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Data pembaruan titik lokasi tidak valid.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const existing = await prisma.mapLocation.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Titik lokasi tidak ditemukan.' });
    }

    if (parsed.data.media_id && !(await ensureMediaExists(parsed.data.media_id))) {
      return res.status(400).json({ success: false, message: 'media_id tidak ditemukan.' });
    }

    const updated = await prisma.mapLocation.update({
      where: { id },
      data: {
        ...parsed.data,
        updated_by: req.user.id,
      },
      include: {
        media: { select: { id: true, url: true, file_name: true } },
      },
    });

    await logAudit(req.user.id, 'UPDATE_MAP_LOCATION', 'MAP_LOCATION', updated.id, {
      name: updated.name,
    });

    return res.json({
      success: true,
      message: 'Titik lokasi berhasil diperbarui.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteLocation(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await prisma.mapLocation.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Titik lokasi tidak ditemukan.' });
    }

    await prisma.mapLocation.delete({ where: { id } });
    await logAudit(req.user.id, 'DELETE_MAP_LOCATION', 'MAP_LOCATION', id, {
      name: existing.name,
    });

    return res.json({ success: true, message: 'Titik lokasi berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPublicHome,
  updateHome,
  getPublicContact,
  updateContact,
  listPublicProfiles,
  getPublicProfileBySlug,
  listAdminProfiles,
  createProfile,
  updateProfile,
  deleteProfile,
  getPublicMap,
  updateMap,
  listAdminLocations,
  createLocation,
  updateLocation,
  deleteLocation,
};
