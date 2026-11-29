const prisma = require('../config/prisma');
const { generateUniquePostSlug, generateExcerpt } = require('../utils/slug');
const { createPostSchema, updatePostSchema } = require('../validators/post.validator');

const POST_SELECT_LIST = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  status: true,
  published_at: true,
  created_at: true,
  updated_at: true,
  thumbnail: {
    select: {
      id: true,
      url: true,
      file_name: true,
    },
  },
  author: {
    select: {
      id: true,
      name: true,
      username: true,
    },
  },
};

const POST_SELECT_DETAIL = {
  ...POST_SELECT_LIST,
  content: true,
};

function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function buildSearchWhere(search) {
  const keyword = String(search || '').trim();
  if (!keyword) return undefined;

  return {
    OR: [
      { title: { contains: keyword, mode: 'insensitive' } },
      { excerpt: { contains: keyword, mode: 'insensitive' } },
      { content: { contains: keyword, mode: 'insensitive' } },
    ],
  };
}

// ==========================================
// PUBLIC ENDPOINTS (Untuk Masyarakat / QR Code)
// ==========================================

async function listPublicPosts(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const searchFilter = buildSearchWhere(req.query.search);

    const where = {
      status: 'PUBLISHED',
      ...(searchFilter || {}),
    };

    const [items, total] = await Promise.all([
      prisma.post.findMany({
        where,
        select: POST_SELECT_LIST,
        orderBy: [{ published_at: 'desc' }, { created_at: 'desc' }],
        skip,
        take: limit,
      }),
      prisma.post.count({ where }),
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

async function getPublicPostBySlug(req, res, next) {
  try {
    const { slug } = req.params;

    const post = await prisma.post.findFirst({
      where: {
        slug,
        status: 'PUBLISHED',
      },
      select: POST_SELECT_DETAIL,
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Berita tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      data: post,
    });
  } catch (err) {
    next(err);
  }
}

// ==========================================
// ADMIN CMS ENDPOINTS (Terproteksi Auth & Role)
// ==========================================

async function listAdminPosts(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const searchFilter = buildSearchWhere(req.query.search);
    const statusQuery = String(req.query.status || '').toUpperCase();

    const where = {
      ...(statusQuery && ['DRAFT', 'PENDING', 'PUBLISHED', 'REJECTED'].includes(statusQuery)
        ? { status: statusQuery }
        : {}),
      ...(searchFilter || {}),
    };

    const [items, total] = await Promise.all([
      prisma.post.findMany({
        where,
        select: POST_SELECT_LIST,
        orderBy: { created_at: 'desc' },
        skip,
        take: limit,
      }),
      prisma.post.count({ where }),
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

async function getAdminPostById(req, res, next) {
  try {
    const { id } = req.params;

    const post = await prisma.post.findUnique({
      where: { id },
      select: POST_SELECT_DETAIL,
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Berita tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      data: post,
    });
  } catch (err) {
    next(err);
  }
}

async function createPost(req, res, next) {
  try {
    const parsed = createPostSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Data berita tidak valid.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const { title, excerpt, content, thumbnail_id, status } = parsed.data;

    if (thumbnail_id) {
      const media = await prisma.media.findUnique({
        where: { id: thumbnail_id },
        select: { id: true },
      });
      if (!media) {
        return res.status(400).json({
          success: false,
          message: 'Thumbnail media tidak ditemukan.',
        });
      }
    }

    const slug = await generateUniquePostSlug(title);
    const finalExcerpt = excerpt && excerpt.length > 0 ? excerpt : generateExcerpt(content);
    const publishedAt = status === 'PUBLISHED' ? new Date() : null;

    const post = await prisma.post.create({
      data: {
        title,
        slug,
        excerpt: finalExcerpt,
        content,
        thumbnail_id: thumbnail_id || null,
        status,
        author_id: req.user.id,
        published_at: publishedAt,
      },
      select: POST_SELECT_DETAIL,
    });

    try {
      await prisma.auditLog.create({
        data: {
          user_id: req.user.id,
          action: 'CREATE_POST',
          entity_type: 'POST',
          entity_id: post.id,
          details: { title: post.title, status: post.status },
        },
      });
    } catch (logErr) {
      console.error('[AuditLog] Gagal mencatat create post:', logErr.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Berita berhasil dibuat.',
      data: post,
    });
  } catch (err) {
    next(err);
  }
}

async function updatePost(req, res, next) {
  try {
    const { id } = req.params;
    const parsed = updatePostSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Data pembaruan berita tidak valid.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Berita tidak ditemukan.',
      });
    }

    const { title, excerpt, content, thumbnail_id, status } = parsed.data;

    if (thumbnail_id) {
      const media = await prisma.media.findUnique({
        where: { id: thumbnail_id },
        select: { id: true },
      });
      if (!media) {
        return res.status(400).json({
          success: false,
          message: 'Thumbnail media tidak ditemukan.',
        });
      }
    }

    const updateData = {};

    if (title !== undefined) {
      updateData.title = title;
      // Hanya ubah slug jika berita masih DRAFT agar link berita PUBLISHED yang sudah tersebar tidak rusak
      if (existing.status !== 'PUBLISHED' && title !== existing.title) {
        updateData.slug = await generateUniquePostSlug(title, existing.id);
      }
    }

    if (content !== undefined) {
      updateData.content = content;
    }

    if (excerpt !== undefined) {
      updateData.excerpt =
        excerpt && excerpt.length > 0
          ? excerpt
          : generateExcerpt(content !== undefined ? content : existing.content);
    }

    if (thumbnail_id !== undefined) {
      updateData.thumbnail_id = thumbnail_id;
    }

    if (status !== undefined) {
      updateData.status = status;
      if (status === 'PUBLISHED' && !existing.published_at) {
        updateData.published_at = new Date();
      }
    }

    const updated = await prisma.post.update({
      where: { id },
      data: updateData,
      select: POST_SELECT_DETAIL,
    });

    try {
      await prisma.auditLog.create({
        data: {
          user_id: req.user.id,
          action: 'UPDATE_POST',
          entity_type: 'POST',
          entity_id: updated.id,
          details: { title: updated.title, status: updated.status },
        },
      });
    } catch (logErr) {
      console.error('[AuditLog] Gagal mencatat update post:', logErr.message);
    }

    return res.json({
      success: true,
      message: 'Berita berhasil diperbarui.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function deletePost(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await prisma.post.findUnique({
      where: { id },
      select: { id: true, title: true },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Berita tidak ditemukan.',
      });
    }

    await prisma.post.delete({ where: { id } });

    try {
      await prisma.auditLog.create({
        data: {
          user_id: req.user.id,
          action: 'DELETE_POST',
          entity_type: 'POST',
          entity_id: id,
          details: { title: existing.title },
        },
      });
    } catch (logErr) {
      console.error('[AuditLog] Gagal mencatat delete post:', logErr.message);
    }

    return res.json({
      success: true,
      message: 'Berita berhasil dihapus.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPublicPosts,
  getPublicPostBySlug,
  listAdminPosts,
  getAdminPostById,
  createPost,
  updatePost,
  deletePost,
};
