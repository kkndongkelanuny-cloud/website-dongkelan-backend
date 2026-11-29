const prisma = require('../config/prisma');
const mediaService = require('../services/media.service');

async function uploadMedia(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'File gambar wajib diunggah (gunakan field "file").',
      });
    }

    const uploaded = await mediaService.saveImage(req.file, req);

    const media = await prisma.media.create({
      data: {
        public_id: uploaded.public_id,
        url: uploaded.url,
        file_name: req.file.originalname,
        mime_type: req.file.mimetype,
        file_size: req.file.size,
        uploaded_by: req.user.id,
      },
    });

    try {
      await prisma.auditLog.create({
        data: {
          user_id: req.user.id,
          action: 'UPLOAD_MEDIA',
          entity_type: 'MEDIA',
          entity_id: media.id,
          details: { file_name: media.file_name, storage: uploaded.storage },
        },
      });
    } catch (logErr) {
      console.error('[AuditLog] Gagal mencatat upload media:', logErr.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Gambar berhasil diunggah.',
      data: {
        ...media,
        storage: uploaded.storage,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listMedia(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.media.findMany({
        orderBy: { created_at: 'desc' },
        skip,
        take: limit,
        include: {
          uploader: {
            select: { id: true, username: true, name: true },
          },
        },
      }),
      prisma.media.count(),
    ]);

    return res.json({
      success: true,
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function deleteMedia(req, res, next) {
  try {
    const { id } = req.params;
    const media = await prisma.media.findUnique({ where: { id } });

    if (!media) {
      return res.status(404).json({
        success: false,
        message: 'Media tidak ditemukan.',
      });
    }

    await mediaService.deleteImage(media.public_id);
    await prisma.media.delete({ where: { id } });

    try {
      await prisma.auditLog.create({
        data: {
          user_id: req.user.id,
          action: 'DELETE_MEDIA',
          entity_type: 'MEDIA',
          entity_id: id,
          details: { public_id: media.public_id, file_name: media.file_name },
        },
      });
    } catch (logErr) {
      console.error('[AuditLog] Gagal mencatat hapus media:', logErr.message);
    }

    return res.json({
      success: true,
      message: 'Media berhasil dihapus.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  uploadMedia,
  listMedia,
  deleteMedia,
};
