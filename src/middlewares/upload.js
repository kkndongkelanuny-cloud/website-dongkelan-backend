const multer = require('multer');

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    const err = new Error('Format file tidak didukung. Gunakan gambar JPG, PNG, atau WebP.');
    err.statusCode = 400;
    return cb(err, false);
  }
  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
});

function uploadSingleImage(fieldName = 'file') {
  return (req, res, next) => {
    upload.single(fieldName)(req, res, (err) => {
      if (!err) return next();

      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'Ukuran gambar terlalu besar. Maksimal 5 MB.',
          });
        }
        return res.status(400).json({
          success: false,
          message: `Gagal mengunggah file: ${err.message}`,
        });
      }

      return next(err);
    });
  };
}

module.exports = {
  uploadSingleImage,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
};
