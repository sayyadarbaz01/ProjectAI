const express = require('express');
const router = express.Router();
const { getClients, getClient, createClient, updateClient, deleteClient } = require('../controllers/clientController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const clientUpload = upload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'aadhaarCard', maxCount: 1 },
  { name: 'panCard', maxCount: 1 },
  { name: 'otherDocuments', maxCount: 10 },
  { name: 'documents', maxCount: 10 },
]);

router.use(protect);
router.route('/').get(getClients).post(clientUpload, createClient);
router.route('/:id').get(getClient).put(clientUpload, updateClient).delete(deleteClient);

module.exports = router;
