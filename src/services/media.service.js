const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const LOCAL_UPLOAD_DIR = path.join(process.cwd(), 'uploads');

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function uploadBufferToCloudinary(buffer, folder = 'dongkelan/media') {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

async function saveImage(file, req) {
  if (isCloudinaryConfigured()) {
    const result = await uploadBufferToCloudinary(file.buffer);
    return {
      public_id: result.public_id,
      url: result.secure_url,
      storage: 'cloudinary',
    };
  }

  // Fallback untuk development lokal saat Cloudinary belum dikonfigurasi
  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  const ext = MIME_TO_EXT[file.mimetype] || '.bin';
  const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(LOCAL_UPLOAD_DIR, uniqueName);

  await fs.writeFile(fullPath, file.buffer);

  const baseUrl = `${req.protocol}://${req.get('host')}`;
  return {
    public_id: `local/${uniqueName}`,
    url: `${baseUrl}/uploads/${uniqueName}`,
    storage: 'local',
  };
}

async function deleteImage(publicId) {
  if (publicId.startsWith('local/')) {
    const fileName = path.basename(publicId);
    const fullPath = path.join(LOCAL_UPLOAD_DIR, fileName);
    try {
      await fs.unlink(fullPath);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    return;
  }

  if (isCloudinaryConfigured()) {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  }
}

module.exports = {
  saveImage,
  deleteImage,
  LOCAL_UPLOAD_DIR,
};
