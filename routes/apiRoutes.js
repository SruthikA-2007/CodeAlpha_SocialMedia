const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');
const { isLoggedIn } = require('../middleware/auth');

// Helper to handle validation errors
const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    next();
};

// --- POSTS API ---

// @route   GET /api/posts
// @desc    Get all posts
router.get('/posts', async (req, res) => {
    try {
        const posts = await Post.find()
            .populate('author', 'username profilePicture')
            .populate({
                path: 'comments',
                populate: { path: 'author', select: 'username' }
            })
            .sort({ createdAt: -1 });
        res.json(posts);
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   POST /api/posts
// @desc    Create a post
router.post('/posts', isLoggedIn, [
    body('content', 'Content is required').notEmpty(),
    validate
], async (req, res) => {
    try {
        const newPost = new Post({
            content: req.body.content,
            imageUrl: req.body.imageUrl,
            author: req.session.user.id
        });
        const post = await newPost.save();
        res.status(201).json(post);
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   GET /api/posts/:id
// @desc    Get post by ID
router.get('/posts/:id', async (req, res) => {
    try {
        const post = await Post.findById(req.params.id)
            .populate('author', 'username profilePicture')
            .populate({
                path: 'comments',
                populate: { path: 'author', select: 'username' }
            });
        if (!post) return res.status(404).json({ message: 'Post not found' });
        res.json(post);
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   PUT /api/posts/:id
// @desc    Update a post
router.put('/posts/:id', isLoggedIn, async (req, res) => {
    try {
        let post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        // Check ownership
        if (post.author.toString() !== req.session.user.id) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        post = await Post.findByIdAndUpdate(req.params.id, 
            { $set: req.body }, 
            { new: true }
        );
        res.json(post);
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   DELETE /api/posts/:id
// @desc    Delete a post
router.delete('/posts/:id', isLoggedIn, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        if (post.author.toString() !== req.session.user.id) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        await post.deleteOne();
        res.json({ message: 'Post removed' });
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// --- LIKES & COMMENTS ---

// @route   POST /api/posts/:id/like
// @desc    Like/Unlike a post
router.post('/posts/:id/like', isLoggedIn, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        const index = post.likes.indexOf(req.session.user.id);
        if (index === -1) {
            post.likes.push(req.session.user.id);
        } else {
            post.likes.splice(index, 1);
        }
        await post.save();
        res.json(post.likes);
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   POST /api/posts/:id/comment
// @desc    Add a comment
router.post('/posts/:id/comment', isLoggedIn, [
    body('text', 'Comment text is required').notEmpty(),
    validate
], async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        const newComment = new Comment({
            text: req.body.text,
            author: req.session.user.id,
            post: req.params.id
        });

        const comment = await newComment.save();
        post.comments.push(comment._id);
        await post.save();

        res.json(comment);
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// --- FOLLOWS ---

// @route   POST /api/users/:id/follow
// @desc    Follow/Unfollow a user
router.post('/users/:id/follow', isLoggedIn, async (req, res) => {
    try {
        if (req.params.id === req.session.user.id) {
            return res.status(400).json({ message: 'Cannot follow yourself' });
        }

        const userToFollow = await User.findById(req.params.id);
        const currentUser = await User.findById(req.session.user.id);

        if (!userToFollow) return res.status(404).json({ message: 'User not found' });

        if (currentUser.following.includes(req.params.id)) {
            currentUser.following.pull(req.params.id);
            userToFollow.followers.pull(req.session.user.id);
        } else {
            currentUser.following.push(req.params.id);
            userToFollow.followers.push(req.session.user.id);
        }

        await currentUser.save();
        await userToFollow.save();

        res.json({ 
            followersCount: userToFollow.followers.length,
            followingCount: userToFollow.following.length
        });
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
