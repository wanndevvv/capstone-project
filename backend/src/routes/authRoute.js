const express = require('express');
const router = express.Router();
const { login, getMe, changePassword } = require('../controllers/authController');
const validate = require('../middlewares/validation');
const { authenticate } = require('../middlewares/auth');
const { loginSchema } = require('../validations/authValidations');

router.post('/login', validate(loginSchema), login);
router.get('/me', authenticate, getMe);
router.put('/change-password', authenticate, changePassword);

module.exports = router;