const prisma = require('../config/prisma');

async function requireAuth(req, res, next) {
  try {
    const userId = req.session?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Sesi tidak ditemukan atau telah berakhir. Silakan login kembali.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        name: true,
        email: true,
        is_active: true,
        role: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!user || !user.is_active) {
      req.session.destroy(() => {});
      return res.status(401).json({
        success: false,
        message: 'Akun tidak aktif atau tidak ditemukan.',
      });
    }

    req.user = {
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      role: user.role.name,
    };

    next();
  } catch (err) {
    next(err);
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Anda harus login terlebih dahulu.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki hak akses untuk tindakan ini.',
      });
    }

    next();
  };
}

module.exports = {
  requireAuth,
  requireRole,
};
