const prisma = require('../config/prisma');

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 200);
}

async function generateUniquePostSlug(title, excludePostId = null) {
  const baseSlug = slugify(title) || `berita-${Date.now()}`;
  let candidate = baseSlug;
  let counter = 2;

  // Pastikan slug benar-benar unik di tabel posts
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const existing = await prisma.post.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });

    if (!existing || (excludePostId && existing.id === excludePostId)) {
      return candidate;
    }

    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
}

function generateExcerpt(content, maxLength = 180) {
  const plain = String(content || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength).trim()}...`;
}

module.exports = {
  slugify,
  generateUniquePostSlug,
  generateExcerpt,
};
