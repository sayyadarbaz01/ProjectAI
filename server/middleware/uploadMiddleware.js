const multer = require('multer');
const path = require('path');
const { uploadRoot } = require('../services/fileStorageService');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadRoot),
  filename: (req, file, cb) => {
    const safeBase = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeBase}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = /pdf|image|jpeg|jpg|png|csv|excel|spreadsheet|text|json|msword|officedocument/.test(file.mimetype || '');
  cb(allowed ? null : new Error('Unsupported file type'), allowed);
};

const upload = multer({ storage, fileFilter, limits: { fileSize: Number(process.env.MAX_UPLOAD_MB || 10) * 1024 * 1024 } });

module.exports = { upload };
