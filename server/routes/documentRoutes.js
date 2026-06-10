const express = require('express');
const router = express.Router();
const { getDocuments, getDocument, createDocument, uploadDocument, updateDocument, deleteDocument } = require('../controllers/documentController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

router.use(protect);
router.route('/').get(getDocuments).post(createDocument);
router.post('/upload', authorize('Admin', 'Manager', 'Accountant', 'CA', 'Consultant'), upload.single('file'), uploadDocument);
router.route('/:id').get(getDocument).put(updateDocument).delete(deleteDocument);

module.exports = router;
