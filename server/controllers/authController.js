const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { getRandomAvatarColor } = require('../utils/colors');

const signToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'collaborative_editor_jwt_secret_dev_key_982341908234',
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    }
  );
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Pick avatar color
    const avatarColor = getRandomAvatarColor();

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      avatarColor
    });

    const token = signToken(user._id);

    return res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        avatarColor: user.avatarColor,
        isGuest: false
      }
    });
  } catch (error) {
    console.error('[Auth Register Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error during registration'
    });
  }
};

// @desc    Login existing user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const token = signToken(user._id);

    return res.status(200).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        avatarColor: user.avatarColor,
        isGuest: false
      }
    });
  } catch (error) {
    console.error('[Auth Login Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error during login'
    });
  }
};

// @desc    Create ephemeral guest session
// @route   POST /api/auth/guest
// @access  Public
const createGuest = async (req, res) => {
  try {
    const { name } = req.body;
    const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
    const guestName = (name && name.trim()) ? name.trim() : `Coder-${randomHex}`;
    const avatarColor = req.body.avatarColor || getRandomAvatarColor();
    const guestId = `guest_${crypto.randomBytes(8).toString('hex')}`;

    const guestProfile = {
      _id: guestId,
      name: guestName,
      avatarColor,
      isGuest: true
    };

    return res.status(200).json({
      success: true,
      user: guestProfile
    });
  } catch (error) {
    console.error('[Auth Guest Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create guest session'
    });
  }
};

// @desc    Get currently logged in user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: {
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        avatarColor: req.user.avatarColor,
        isGuest: false
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve profile'
    });
  }
};

module.exports = {
  register,
  login,
  createGuest,
  getMe
};
