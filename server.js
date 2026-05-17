/**
 * Social Media Platform Server
 * Core Technologies: Node.js, Express, MongoDB, EJS, Bootstrap
 */

require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoDBStore = require('connect-mongodb-session')(session);
const path = require('path');
const methodOverride = require('method-override');

const app = express();
const PORT = process.env.PORT || 3000;

// --- Database Connection ---
// --- Database Connection & Server Start Sequence ---
const startServer = async () => {
    let sessionStore;

    try {
        console.log('🔌 Connecting to MongoDB...');
        // Try to connect to MongoDB with a short 3-second timeout
        await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
        console.log('✅ MongoDB Connected Successfully');
        global.isFallbackMode = false;

        // Session Configuration for MongoDB
        const store = new MongoDBStore({
            uri: process.env.MONGODB_URI,
            collection: 'sessions'
        });

        store.on('error', function(error) {
            console.error('❌ Session Store Error:', error.message);
        });

        sessionStore = store;
    } catch (err) {
        console.log('\n⚠️  MongoDB Atlas Connection Failed or Timed Out.');
        console.log('👉 Reason:', err.message);
        console.log('🚀 ENTERING LOCAL SANDBOX MODE (Offline Fallback DB + Session)');
        console.log('👉 Tip: Your accounts, posts, likes, comments, and sessions will save to local "db.json"');

        global.isFallbackMode = true;
        sessionStore = new session.MemoryStore();
    }

    // --- Session Configuration ---
    app.use(session({
        secret: process.env.SESSION_SECRET || 'fallback_secret',
        resave: false,
        saveUninitialized: false,
        store: sessionStore,
        cookie: {
            maxAge: 1000 * 60 * 60 * 24 // 1 day
        }
    }));

    // Global variables for templates
    app.use((req, res, next) => {
        res.locals.user = req.session.user || null;
        res.locals.isSandbox = global.isFallbackMode;
        next();
    });

    // --- Routes ---
    app.use('/auth', require('./routes/auth'));
    app.use('/profile', require('./routes/userRoutes'));
    app.use('/api', require('./routes/apiRoutes'));
    app.use('/', require('./routes/postRoutes'));

    // 404 Handler
    app.use((req, res) => {
        res.status(404).render('index', { 
            title: '404 - Not Found', 
            posts: [], 
            user: req.session.user 
        });
    });

    // --- Start Server ---
    app.listen(PORT, () => {
        console.log(`\n🚀 Server is running on http://localhost:${PORT}`);
        if (global.isFallbackMode) {
            console.log('🔒 Run Status: [LOCAL SANDBOX MODE - ACTIVE]');
        } else {
            console.log('🔒 Run Status: [CONNECTED TO MONGODB ATLAS]');
        }
        console.log(`Press Ctrl+C to stop`);
    });
};

// --- Middleware ---
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method')); // To support DELETE/PUT from forms
app.use(express.static(path.join(__dirname, 'public')));

// Set View Engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// --- Request Logger ---
app.use((req, res, next) => {
    console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
    if (req.method === 'POST') {
        console.log('POST Body:', req.body);
    }
    next();
});

// Trigger Start Sequence
startServer();

