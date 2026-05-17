const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { isGuest } = require('../middleware/auth');

// @route   GET /auth/register
// @desc    Show registration form
router.get('/register', isGuest, (req, res) => {
    res.render('auth/register', { title: 'Register' });
});

// @route   POST /auth/register
// @desc    Process registration
router.post('/register', async (req, res) => {
    console.log('Registration attempt:', req.body);
    const { username, email, password } = req.body;
    try {
        // Validate password length
        if (!password || password.length < 8) {
            return res.redirect('/auth/register?error=' + encodeURIComponent('Password must be at least 8 characters long.'));
        }

        // Check if user already exists
        let user = await User.findOne({ $or: [{ email }, { username }] });
        if (user) {
            console.log('Registration failed: User already exists');
            return res.redirect('/auth/register?error=' + encodeURIComponent('Registration failed: Username or Email already exists.'));
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create new user
        user = new User({
            username,
            email,
            password: hashedPassword
        });

        await user.save();
        console.log(`User created successfully: ${username}`);
        res.redirect('/auth/login?success=' + encodeURIComponent('Registration successful! Please login.'));
    } catch (err) {
        console.error('Registration Error:', err);
        res.redirect('/auth/register?error=' + encodeURIComponent('Registration error: ' + err.message));
    }
});

// @route   GET /auth/login
// @desc    Show login form
router.get('/login', isGuest, (req, res) => {
    res.render('auth/login', { title: 'Login' });
});

// @route   POST /auth/login
// @desc    Process login
router.post('/login', async (req, res) => {
    console.log('Login attempt:', req.body.email);
    const { email, password } = req.body;
    try {
        // Find user by email
        const user = await User.findOne({ email });
        if (!user) {
            console.log(`Login failed: No user found with email ${email}`);
            return res.redirect('/auth/login?error=' + encodeURIComponent('Login failed: Invalid email or password.'));
        }

        // Compare password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            console.log(`Login failed: Password mismatch for user ${email}`);
            return res.redirect('/auth/login?error=' + encodeURIComponent('Login failed: Invalid email or password.'));
        }

        // Set session
        req.session.user = {
            id: user._id,
            username: user.username
        };

        // Explicitly save the session to the store before redirecting to avoid race condition!
        req.session.save((err) => {
            if (err) {
                console.error('Session Save Error:', err);
                return res.redirect('/auth/login?error=' + encodeURIComponent('Session storage failed. Please try again.'));
            }
            console.log(`User ${user.username} logged in successfully, session saved.`);
            res.redirect('/?success=' + encodeURIComponent(`Welcome back, @${user.username}!`));
        });
    } catch (err) {
        console.error('Login Error:', err);
        res.redirect('/auth/login?error=' + encodeURIComponent('Login error: ' + err.message));
    }
});

// @route   GET /auth/logout
// @desc    Logout user
router.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) console.error('Logout Error:', err);
        res.redirect('/auth/login');
    });
});

module.exports = router;
