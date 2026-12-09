const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { OAuth2Client } = require('google-auth-library');
const googleClient = new OAuth2Client();
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// Generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post(
    '/register',
    [
        body('name').notEmpty().withMessage('Name is required'),
        body('email').isEmail().withMessage('Valid email is required'),
        body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { name, email, password } = req.body;

        try {
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                return res.status(400).json({ message: 'User already exists with this email' });
            }

            const user = await User.create({ name, email, password });

            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                token: generateToken(user._id),
            });
        } catch (error) {
            console.error('Register error:', error);
            res.status(500).json({ message: 'Server error' });
        }
    }
);

// @route   POST /api/auth/login
// @desc    Login user & get token
// @access  Public
router.post(
    '/login',
    [
        body('email').isEmail().withMessage('Valid email is required'),
        body('password').notEmpty().withMessage('Password is required'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { email, password } = req.body;

        try {
            const user = await User.findOne({ email });
            if (!user || !user.password) {
                return res.status(401).json({ message: 'Invalid email or password' });
            }

            const isMatch = await user.matchPassword(password);
            if (!isMatch) {
                return res.status(401).json({ message: 'Invalid email or password' });
            }

            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                token: generateToken(user._id),
            });
        } catch (error) {
            console.error('Login error:', error);
            res.status(500).json({ message: 'Server error' });
        }
    }
);

// @route   GET /api/auth/me
// @desc    Get current logged-in user
// @access  Private
router.get('/me', protect, async (req, res) => {
    res.json({
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        avatar: req.user.avatar,
    });
});

// @route   POST /api/auth/google
// @desc    Sign in using a verified Google ID token
// @access  Public
router.post('/google', async (req, res) => {
    const credential = req.body?.credential;
    if (typeof credential !== 'string' || !credential) {
        return res.status(400).json({ message: 'A Google sign-in credential is required' });
    }
    if (!process.env.GOOGLE_CLIENT_ID) {
        return res.status(503).json({ message: 'Google sign-in is unavailable' });
    }

    let profile;
    try {
        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID,
        });
        profile = ticket.getPayload();
    } catch {
        return res.status(401).json({ message: 'Google could not verify this sign-in' });
    }
    if (!profile?.sub || !profile.email || profile.email_verified !== true) {
        return res.status(401).json({ message: 'A verified Google email address is required' });
    }

    const { sub: googleId, email, name, picture: avatar } = profile;
    try {
        let user = await User.findOne({ googleId });
        if (!user) {
            const existing = await User.findOne({ email });
            if (existing) {
                const authoritativeEmail = email.toLowerCase().endsWith('@gmail.com') || Boolean(profile.hd);
                if (existing.googleId || !authoritativeEmail) {
                    return res.status(409).json({ message: 'Use your existing sign-in method for this email' });
                }
                user = await User.findOneAndUpdate(
                    { _id: existing._id, googleId: null },
                    { $set: { googleId, avatar } },
                    { new: true }
                );
                if (!user) return res.status(409).json({ message: 'Please sign in again' });
            } else {
                user = await User.create({ name: name || email, email, googleId, avatar });
            }
        }

        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            avatar: user.avatar,
            token: generateToken(user._id),
        });
    } catch (error) {
        console.error('Google auth error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
