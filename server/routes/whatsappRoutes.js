const express = require('express');
const router = express.Router();
const { getMessages, sendMessage, getTemplates, createTemplate, updateTemplate, deleteTemplate, getWebStatus, startWebClient, logoutWebClient } = require('../controllers/whatsappController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);
router.route('/messages').get(getMessages).post(sendMessage);
router.route('/web/status').get(getWebStatus);
router.route('/web/start').post(startWebClient);
router.route('/web/logout').post(logoutWebClient);

router.route('/templates').get(getTemplates).post(createTemplate);
router.route('/templates/:id').put(updateTemplate).delete(deleteTemplate);

module.exports = router;
