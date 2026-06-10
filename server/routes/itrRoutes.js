const express = require('express');
const router = express.Router();
const { getITRFilings, getITRFiling, createITRFiling, updateITRFiling, deleteITRFiling } = require('../controllers/itrController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);
router.route('/').get(getITRFilings).post(createITRFiling);
router.route('/:id').get(getITRFiling).put(updateITRFiling).delete(deleteITRFiling);

module.exports = router;
