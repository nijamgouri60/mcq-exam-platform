const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const UserSession = require('../models/UserSession');

const SALT_ROUNDS = 10;

function signToken(user, jti) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, jti },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
  );
}

exports.register = async (req, res) => {
  try {
    const { name, email, password, rollNumber, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'name, email and password are required.' });
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters.' });

    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ message: 'An account with this email already exists.' });

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const safeRole = role === 'examiner' ? 'examiner' : 'student';
    const user = await User.create({ name, email: normalizedEmail, passwordHash, role: safeRole, rollNumber: rollNumber || null });

    return res.status(201).json({ message: 'Registration successful.', userId: user._id });
  } catch (err) {
    console.error('[authController.register]', err);
    if (err.code === 11000) return res.status(409).json({ message: 'An account with this email already exists.' });
    return res.status(500).json({ message: 'Registration failed due to a server error.' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password, deviceLabel } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'email and password are required.' });

    const user = await User.findOne({ email: email.trim().toLowerCase() }).lean();
    if (!user) return res.status(401).json({ message: 'Invalid email or password.' });
    if (!user.isActive) return res.status(403).json({ message: 'This account has been deactivated.' });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ message: 'Invalid email or password.' });

    const jti = crypto.randomUUID();
    const token = signToken(user, jti);
    await UserSession.create({ userId: user._id, jti, ipAddress: req.ip, userAgent: req.headers['user-agent'] || null, deviceLabel: deviceLabel || null });

    return res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    console.error('[authController.login]', err);
    return res.status(500).json({ message: 'Login failed due to a server error.' });
  }
};

exports.logout = async (req, res) => {
  try {
    await UserSession.updateOne({ jti: req.user.jti }, { $set: { isRevoked: true, logoutAt: new Date() } });
    return res.json({ message: 'Logged out successfully.' });
  } catch (err) {
    console.error('[authController.logout]', err);
    return res.status(500).json({ message: 'Logout failed due to a server error.' });
  }
};

exports.activeSessions = async (req, res) => {
  try {
    const sessions = await UserSession.find({ userId: req.user.id, isRevoked: false })
      .select('_id ipAddress userAgent deviceLabel loginAt')
      .sort({ loginAt: -1 })
      .lean();
    return res.json({ sessions });
  } catch (err) {
    console.error('[authController.activeSessions]', err);
    return res.status(500).json({ message: 'Could not fetch active sessions.' });
  }
};
