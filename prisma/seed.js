const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('1. Seeding roles...');
  const roles = [
    { id: 1, name: 'SUPERADMIN' },
    { id: 2, name: 'EDITOR' },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: {},
      create: role,
    });
  }

  // Sinkronkan sequence roles_id_seq agar insert role baru tidak bentrok ID
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('roles', 'id'), COALESCE((SELECT MAX(id) FROM roles), 1), true);`
  );
  console.log('   Roles ready: SUPERADMIN, EDITOR');

  console.log('2. Seeding default Superadmin user...');
  const defaultPassword = process.env.ADMIN_INITIAL_PASSWORD || 'Dongkelan2026!';
  const passwordHash = await bcrypt.hash(defaultPassword, 12);

  await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      role_id: 1,
      username: 'admin',
      name: 'Administrator Padukuhan Dongkelan',
      email: 'admin@dongkelan.id',
      password_hash: passwordHash,
      is_active: true,
    },
  });
  console.log('   Superadmin ready (username: admin)');

  console.log('3. Seeding singleton tables (home_settings, contacts, maps)...');
  await prisma.homeSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      hero_title: 'Sugeng Rawuh di Padukuhan Dongkelan',
      hero_description:
        'Mengenal lebih dekat lingkungan, potensi, budaya, dan kehidupan masyarakat Padukuhan Dongkelan.',
      about_title: 'Tentang Dongkelan',
      about_description:
        'Padukuhan Dongkelan merupakan salah satu wilayah di Kalurahan Sidorejo, Kapanewon Godean, Kabupaten Sleman yang memiliki kehidupan masyarakat, budaya, dan potensi lokal yang menjadi bagian dari identitas wilayah.',
    },
  });

  await prisma.contact.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      address:
        'Padukuhan Dongkelan, Kalurahan Sidorejo, Kapanewon Godean, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55264.',
      phone: '+6285-123-456-789',
      email: 'kkndongkelanuny@gmail.com',
      extra_info: 'Jam pelayanan sekretariat padukuhan menyesuaikan jadwal dukuh setempat.',
    },
  });

  await prisma.map.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      title: 'Peta Padukuhan Dongkelan',
      description:
        'Temukan lokasi Padukuhan Dongkelan melalui peta digital untuk memudahkan masyarakat maupun pengunjung mengetahui letak dan akses menuju wilayah padukuhan.',
    },
  });

  console.log('Seeding selesai dengan sukses!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
