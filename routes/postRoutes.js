const express = require('express');
const router = express.Router();
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const { isLoggedIn } = require('../middleware/auth');

// @route   GET /
// @desc    Show all posts (Feed)
router.get('/', isLoggedIn, async (req, res) => {
    try {
        const posts = await Post.find()
            .populate('author', 'username')
            .populate({
                path: 'comments',
                populate: { path: 'author', select: 'username' }
            })
            .sort({ createdAt: -1 });
        
        res.render('index', { 
            title: 'Feed', 
            posts, 
            user: req.session.user 
        });
    } catch (err) {
        console.error('Feed Error:', err);
        res.status(500).send('Server Error');
    }
});

// @route   GET /create
// @desc    Show create post form
router.get('/create', isLoggedIn, (req, res) => {
    res.render('createPost', { 
        title: 'Create Post', 
        user: req.session.user 
    });
});

// @route   POST /create
// @desc    Process post creation
router.post('/create', isLoggedIn, async (req, res) => {
    const { content, imageUrl } = req.body;
    try {
        if (!content || content.trim() === '') {
            return res.redirect('/create');
        }

        const newPost = new Post({
            content,
            imageUrl,
            author: req.session.user.id
        });

        await newPost.save();
        res.redirect('/');
    } catch (err) {
        console.error('Post Creation Error:', err);
        res.redirect('/create');
    }
});

// @route   POST /comment/:postId
// @desc    Add a comment to a post
router.post('/comment/:postId', isLoggedIn, async (req, res) => {
    const { text } = req.body;
    const { postId } = req.params;
    try {
        if (!text || text.trim() === '') {
            if (req.xhr || req.headers.accept.indexOf('json') > -1) {
                return res.status(400).json({ message: 'Comment text is required' });
            }
            return res.redirect('/');
        }

        const comment = new Comment({
            text,
            author: req.session.user.id,
            post: postId
        });

        await comment.save();

        // Add comment reference to post
        await Post.findByIdAndUpdate(postId, { 
            $push: { comments: comment._id } 
        });

        if (req.xhr || req.headers.accept.indexOf('json') > -1) {
            return res.json({ 
                message: 'Comment added',
                username: req.session.user.username,
                text: comment.text 
            });
        }

        res.redirect('/');
    } catch (err) {
        console.error('Comment Error:', err);
        if (req.xhr || req.headers.accept.indexOf('json') > -1) {
            return res.status(500).json({ message: 'Server Error' });
        }
        res.redirect('/');
    }
});

// @route   POST /delete/:postId
// @desc    Delete a post
router.post('/delete/:postId', isLoggedIn, async (req, res) => {
    try {
        const post = await Post.findById(req.params.postId);
        
        // Check if post exists and user is the author
        if (!post || post.author.toString() !== req.session.user.id) {
            return res.redirect('/');
        }

        // Delete associated comments first
        await Comment.deleteMany({ post: post._id });
        // Delete post
        await post.deleteOne();

        res.redirect('/');
    } catch (err) {
        console.error('Post Deletion Error:', err);
        res.redirect('/');
    }
});

// @route   POST /like/:postId
// @desc    Toggle like on a post
router.post('/like/:postId', isLoggedIn, async (req, res) => {
    try {
        const post = await Post.findById(req.params.postId);
        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }

        const index = post.likes.indexOf(req.session.user.id);
        if (index === -1) {
            // Like
            post.likes.push(req.session.user.id);
        } else {
            // Unlike
            post.likes.splice(index, 1);
        }

        await post.save();
        res.json({ 
            likesCount: post.likes.length, 
            isLiked: index === -1 
        });
    } catch (err) {
        console.error('Like Error:', err);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
