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

  console.log('4. Seeding default profiles & map locations...');
  const defaultProfiles = [
    {
      slug: 'sejarah',
      title: 'Sejarah Padukuhan Dongkelan',
      content:
        'Padukuhan Dongkelan merupakan salah satu padukuhan yang berada di wilayah Kalurahan Sidorejo, Kapanewon Godean, Kabupaten Sleman, Daerah Istimewa Yogyakarta. Masyarakat Padukuhan Dongkelan dikenal menjunjung tinggi nilai gotong royong, kerukunan, serta pelestarian budaya lokal.',
      sort_order: 1,
    },
    {
      slug: 'potensi',
      title: 'Potensi dan Keunggulan Wilayah',
      content:
        'Padukuhan Dongkelan memiliki potensi pertanian lahan subur khas wilayah Godean, peternakan rakyat, serta berbagai usaha mikro kecil dan menengah (UMKM) warga yang terus berkembang.',
      sort_order: 2,
    },
    {
      slug: 'lpm',
      title: 'Lembaga Pemberdayaan Masyarakat (LPM)',
      content:
        'Lembaga Pemberdayaan Masyarakat (LPM) Padukuhan Dongkelan berperan sebagai mitra perangkat padukuhan dalam merencanakan, menggerakkan, dan mengawal pembangunan berbasis partisipasi warga.',
      sort_order: 3,
    },
    {
      slug: 'karang-taruna',
      title: 'Karang Taruna Padukuhan Dongkelan',
      content:
        'Karang Taruna merupakan wadah pengembangan generasi muda Padukuhan Dongkelan dalam bidang sosial, kepemudaan, olahraga, seni budaya, serta kegiatan kemasyarakatan.',
      sort_order: 4,
    },
  ];

  for (const prof of defaultProfiles) {
    await prisma.profile.upsert({
      where: { slug: prof.slug },
      update: {},
      create: {
        ...prof,
        is_published: true,
      },
    });
  }

  const existingLocCount = await prisma.mapLocation.count({ where: { map_id: 1 } });
  if (existingLocCount === 0) {
    await prisma.mapLocation.createMany({
      data: [
        {
          map_id: 1,
          name: 'Masjid Prawirosetiko',
          location_type: 'IBADAH',
          description: 'Pusat kegiatan ibadah, pengajian, dan pembinaan keagamaan warga Padukuhan Dongkelan.',
          latitude: -7.76895,
          longitude: 110.29325,
          is_active: true,
        },
        {
          map_id: 1,
          name: 'Masjid Al-Furqon',
          location_type: 'IBADAH',
          description: 'Tempat ibadah dan kegiatan sosial kemasyarakatan warga sekitar Padukuhan Dongkelan.',
          latitude: -7.76985,
          longitude: 110.29415,
          is_active: true,
        },
        {
          map_id: 1,
          name: 'Balai Padukuhan Dongkelan',
          location_type: 'FASILITAS_UMUM',
          description: 'Pusat musyawarah warga, pertemuan RT/RW, posyandu, dan layanan masyarakat padukuhan.',
          latitude: -7.7694,
          longitude: 110.2937,
          is_active: true,
        },
      ],
    });
  }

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
