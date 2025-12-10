const express = require('express');
const router = express.Router();
const configController = require('../controllers/configController');
const { authMiddleware } = require('../middleware/auth');
const multer = require('multer');

const upload = multer({ dest: 'uploads/' });

router.get('/', authMiddleware, configController.getConfig);
router.put('/', authMiddleware, configController.updateConfig);
router.post('/form/upload', authMiddleware, upload.single('file'), configController.uploadRegistrationForm);
router.post('/upload-registration', authMiddleware, upload.single('file'), configController.uploadStudentRegistration);
router.delete('/form', authMiddleware, configController.deleteRegistrationForm);

module.exports = router;
