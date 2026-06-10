const express = require('express');
const router = express.Router();
const controller = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);
router.get('/config', controller.getAIConfig);
router.post('/knowledge', controller.ingestKnowledge);
router.get('/knowledge/search', controller.searchKnowledge);
router.post('/ask', controller.ask);
router.post('/summarize-document', controller.summarizeDocument);
router.post('/generate-reminder', controller.generateReminder);

module.exports = router;
