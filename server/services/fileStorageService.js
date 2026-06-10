const fs = require('fs');
const path = require('path');

const uploadRoot = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadRoot)) fs.mkdirSync(uploadRoot, { recursive: true });

const getPublicFileInfo = (file) => {
  if (!file) return null;
  return {
    originalName: file.originalname,
    filename: file.filename,
    mimetype: file.mimetype,
    sizeBytes: file.size,
    storage: process.env.FILE_STORAGE_PROVIDER || 'local',
    filePath: file.path,
    url: `/uploads/${file.filename}`,
  };
};

const deleteLocalFile = async (filePath) => {
  if (!filePath || !(filePath || '').includes('uploads')) return false;
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    return true;
  } catch (err) {
    return false;
  }
};

module.exports = { uploadRoot, getPublicFileInfo, deleteLocalFile };
