const express = require('express');
const router = express.Router();
const { getGSTFilings, getGSTFiling, createGSTFiling, updateGSTFiling, deleteGSTFiling } = require('../controllers/gstController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);
router.route('/').get(getGSTFilings).post(createGSTFiling);
router.route('/:id').get(getGSTFiling).put(updateGSTFiling).delete(deleteGSTFiling);

module.exports = router;
