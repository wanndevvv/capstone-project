const express = require('express');
const router = express.Router();
const { login, getMe, changePassword } = require('../controllers/authController');
const validate = require('../middlewares/validation');
const { authenticate } = require('../middlewares/auth');
const { loginSchema, changePasswordSchema } = require('../validations/authValidations');

router.post('/login', validate(loginSchema), login);
router.get('/me', authenticate, getMe);
router.post('/change-password', authenticate, validate(changePasswordSchema), changePassword);
router.put('/change-password', authenticate, validate(changePasswordSchema), changePassword);

module.exports = router;