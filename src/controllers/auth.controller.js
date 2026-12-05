const bcrypt = require('bcryptjs');
const svgCaptcha = require('svg-captcha');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { changePasswordSchema } = require('../validators/user.validator');

const CAPTCHA_TTL_MS = 5 * 60 * 1000; // Captcha berlaku 5 menit

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username wajib diisi.'),
  password: z.string().min(1, 'Password wajib diisi.'),
  captcha: z.string().trim().min(1, 'Captcha wajib diisi.'),
});

function getCaptcha(req, res) {
  const captcha = svgCaptcha.create({
    size: 5,
    noise: 2,
    color: true,
    background: '#ffffff',
    ignoreChars: '0o1ilI', // Hindari karakter mirip agar mudah dibaca
    width: 160,
    height: 48,
  });

  req.session.captcha = {
    text: captcha.text.toLowerCase(),
    expiresAt: Date.now() + CAPTCHA_TTL_MS,
  };

  if (req.query.format === 'svg') {
    res.type('svg');
    return res.status(200).send(captcha.data);
  }

  return res.json({
    success: true,
    data: {
      svg: captcha.data,
    },
  });
}

async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Data login tidak valid.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const { username, password, captcha } = parsed.data;

    // 1. Verifikasi Captcha (single-use: langsung hapus setelah dicek)
    const savedCaptcha = req.session.captcha;
    delete req.session.captcha;

    if (!savedCaptcha || Date.now() > savedCaptcha.expiresAt) {
      return res.status(400).json({
        success: false,
        message: 'Captcha kedaluwarsa atau belum dimuat. Silakan muat ulang captcha.',
      });
    }

    if (captcha.toLowerCase() !== savedCaptcha.text) {
      return res.status(400).json({
        success: false,
        message: 'Kode captcha tidak sesuai.',
      });
    }

    // 2. Cari user berdasarkan username
    const user = await prisma.user.findUnique({
      where: { username },
      include: { role: true },
    });

    if (!user || !user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password salah.',
      });
    }

    // 3. Bandingkan password dengan bcrypt hash
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password salah.',
      });
    }

    // 4. Regenerasi Session ID untuk mencegah Session Fixation Attack
    req.session.regenerate(async (regenErr) => {
      if (regenErr) return next(regenErr);

      req.session.userId = user.id;
      req.session.role = user.role.name;

      // Catat aktivitas login ke audit_logs
      try {
        await prisma.auditLog.create({
          data: {
            user_id: user.id,
            action: 'LOGIN',
            entity_type: 'USER',
            entity_id: user.id,
            details: { ip: req.ip },
          },
        });
      } catch (logErr) {
        console.error('[AuditLog] Gagal mencatat login:', logErr.message);
      }

      req.session.save((saveErr) => {
        if (saveErr) return next(saveErr);

        return res.json({
          success: true,
          message: 'Login berhasil.',
          data: {
            id: user.id,
            username: user.username,
            name: user.name,
            email: user.email,
            role: user.role.name,
          },
        });
      });
    });
  } catch (err) {
    next(err);
  }
}

function getMe(req, res) {
  return res.json({
    success: true,
    data: req.user,
  });
}

async function logout(req, res, next) {
  try {
    const userId = req.user?.id;

    if (userId) {
      try {
        await prisma.auditLog.create({
          data: {
            user_id: userId,
            action: 'LOGOUT',
            entity_type: 'USER',
            entity_id: userId,
            details: { ip: req.ip },
          },
        });
      } catch (logErr) {
        console.error('[AuditLog] Gagal mencatat logout:', logErr.message);
      }
    }

    req.session.destroy((err) => {
      if (err) return next(err);
      res.clearCookie('dongkelan.sid');
      return res.json({
        success: true,
        message: 'Logout berhasil.',
      });
    });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Data ubah password tidak valid.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const { currentPassword, newPassword } = parsed.data;
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Akun tidak ditemukan.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Password saat ini tidak sesuai.',
      });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { password_hash: newHash },
    });

    try {
      await prisma.auditLog.create({
        data: {
          user_id: user.id,
          action: 'CHANGE_PASSWORD',
          entity_type: 'USER',
          entity_id: user.id,
          details: { ip: req.ip },
        },
      });
    } catch (logErr) {
      console.error('[AuditLog] Gagal mencatat change password:', logErr.message);
    }

    return res.json({
      success: true,
      message: 'Password berhasil diperbarui.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getCaptcha,
  login,
  getMe,
  logout,
  changePassword,
};
