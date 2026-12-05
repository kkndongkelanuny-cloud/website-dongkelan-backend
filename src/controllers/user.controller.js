const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');
const { createUserSchema, updateUserSchema } = require('../validators/user.validator');

const USER_SELECT_SAFE = {
  id: true,
  username: true,
  name: true,
  email: true,
  is_active: true,
  created_at: true,
  updated_at: true,
  role: {
    select: {
      id: true,
      name: true,
    },
  },
};

function formatUser(u) {
  return {
    id: u.id,
    username: u.username,
    name: u.name,
    email: u.email,
    is_active: u.is_active,
    role: u.role?.name || null,
    created_at: u.created_at,
    updated_at: u.updated_at,
  };
}

async function listUsers(req, res, next) {
  try {
    const users = await prisma.user.findMany({
      select: USER_SELECT_SAFE,
      orderBy: { created_at: 'asc' },
    });

    return res.json({
      success: true,
      data: users.map(formatUser),
    });
  } catch (err) {
    next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Data akun tidak valid.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const { username, name, password, role } = parsed.data;
    const email = parsed.data.email ? parsed.data.email : null;

    const existingUsername = await prisma.user.findUnique({ where: { username } });
    if (existingUsername) {
      return res.status(409).json({
        success: false,
        message: `Username "${username}" sudah digunakan.`,
      });
    }

    if (email) {
      const existingEmail = await prisma.user.findUnique({ where: { email } });
      if (existingEmail) {
        return res.status(409).json({
          success: false,
          message: `Email "${email}" sudah digunakan.`,
        });
      }
    }

    const roleRecord = await prisma.role.findUnique({ where: { name: role } });
    if (!roleRecord) {
      return res.status(400).json({
        success: false,
        message: `Role "${role}" tidak ditemukan.`,
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const created = await prisma.user.create({
      data: {
        username,
        name,
        email,
        password_hash: passwordHash,
        role_id: roleRecord.id,
        is_active: true,
      },
      select: USER_SELECT_SAFE,
    });

    try {
      await prisma.auditLog.create({
        data: {
          user_id: req.user.id,
          action: 'CREATE_USER',
          entity_type: 'USER',
          entity_id: created.id,
          details: { username: created.username, role },
        },
      });
    } catch (logErr) {
      console.error('[AuditLog] Gagal mencatat create user:', logErr.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Akun pengelola berhasil dibuat.',
      data: formatUser(created),
    });
  } catch (err) {
    next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const { id } = req.params;
    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Data pembaruan akun tidak valid.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const target = await prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });

    if (!target) {
      return res.status(404).json({
        success: false,
        message: 'Akun tidak ditemukan.',
      });
    }

    const { name, role, is_active, password } = parsed.data;
    const email = parsed.data.email === '' ? null : parsed.data.email;

    // Proteksi anti-lockout: Superadmin tidak boleh menonaktifkan atau menurunkan role dirinya sendiri
    if (target.id === req.user.id) {
      if (is_active === false) {
        return res.status(400).json({
          success: false,
          message: 'Anda tidak dapat menonaktifkan akun Anda sendiri.',
        });
      }
      if (role && role !== 'SUPERADMIN') {
        return res.status(400).json({
          success: false,
          message: 'Anda tidak dapat menurunkan role akun Anda sendiri.',
        });
      }
    }

    if (email && email !== target.email) {
      const existingEmail = await prisma.user.findUnique({ where: { email } });
      if (existingEmail) {
        return res.status(409).json({
          success: false,
          message: `Email "${email}" sudah digunakan akun lain.`,
        });
      }
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (parsed.data.email !== undefined) updateData.email = email;
    if (is_active !== undefined) updateData.is_active = is_active;

    if (role !== undefined) {
      const roleRecord = await prisma.role.findUnique({ where: { name: role } });
      if (!roleRecord) {
        return res.status(400).json({
          success: false,
          message: `Role "${role}" tidak ditemukan.`,
        });
      }
      updateData.role_id = roleRecord.id;
    }

    if (password !== undefined) {
      updateData.password_hash = await bcrypt.hash(password, 12);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: USER_SELECT_SAFE,
    });

    try {
      await prisma.auditLog.create({
        data: {
          user_id: req.user.id,
          action: 'UPDATE_USER',
          entity_type: 'USER',
          entity_id: updated.id,
          details: {
            username: updated.username,
            role: updated.role.name,
            is_active: updated.is_active,
            password_reset: Boolean(password),
          },
        },
      });
    } catch (logErr) {
      console.error('[AuditLog] Gagal mencatat update user:', logErr.message);
    }

    return res.json({
      success: true,
      message: 'Akun pengelola berhasil diperbarui.',
      data: formatUser(updated),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listUsers,
  createUser,
  updateUser,
};
