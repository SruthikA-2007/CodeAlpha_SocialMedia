const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Post = require('../models/Post');
const { isLoggedIn } = require('../middleware/auth');

// @route   GET /profile/:username
// @desc    Show user profile
router.get('/:username', isLoggedIn, async (req, res) => {
    try {
        const userProfile = await User.findOne({ username: req.params.username })
            .populate('followers', 'username')
            .populate('following', 'username');

        if (!userProfile) {
            return res.status(404).send('User not found');
        }

        const posts = await Post.find({ author: userProfile._id })
            .populate('author', 'username')
            .populate({
                path: 'comments',
                populate: { path: 'author', select: 'username' }
            })
            .sort({ createdAt: -1 });

        res.render('profile', { 
            title: `${userProfile.username}'s Profile`,
            userProfile,
            posts,
            user: req.session.user
        });
    } catch (err) {
        console.error('Profile Error:', err);
        res.status(500).send('Server Error');
    }
});

// @route   GET /profile/edit/:username
// @desc    Show edit profile form
router.get('/edit/:username', isLoggedIn, async (req, res) => {
    if (req.params.username !== req.session.user.username) {
        return res.redirect(`/profile/${req.params.username}`);
    }

    try {
        const user = await User.findOne({ username: req.params.username });
        res.render('editProfile', { 
            title: 'Edit Profile', 
            userProfile: user,
            user: req.session.user 
        });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// @route   POST /profile/edit/:username
// @desc    Process profile update
router.post('/edit/:username', isLoggedIn, async (req, res) => {
    if (req.params.username !== req.session.user.username) {
        return res.redirect('/');
    }

    const { bio, profilePicture } = req.body;
    try {
        await User.findOneAndUpdate(
            { username: req.params.username },
            { bio, profilePicture }
        );
        res.redirect(`/profile/${req.params.username}`);
    } catch (err) {
        console.error('Update Error:', err);
        res.redirect(`/profile/edit/${req.params.username}`);
    }
});

// @route   POST /profile/follow/:userId
// @desc    Follow/Unfollow a user
router.post('/follow/:userId', isLoggedIn, async (req, res) => {
    try {
        if (req.params.userId === req.session.user.id) {
            return res.status(400).json({ message: 'You cannot follow yourself' });
        }

        const targetUser = await User.findById(req.params.userId);
        const currentUser = await User.findById(req.session.user.id);

        if (!targetUser || !currentUser) {
            return res.status(404).json({ message: 'User not found' });
        }

        const isFollowing = currentUser.following.includes(targetUser._id);

        if (isFollowing) {
            // Unfollow
            currentUser.following.pull(targetUser._id);
            targetUser.followers.pull(currentUser._id);
        } else {
            // Follow
            currentUser.following.push(targetUser._id);
            targetUser.followers.push(currentUser._id);
        }

        await currentUser.save();
        await targetUser.save();

        res.json({ 
            isFollowing: !isFollowing,
            followersCount: targetUser.followers.length,
            followingCount: targetUser.following.length
        });
    } catch (err) {
        console.error('Follow Error:', err);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
