# 🌐 SocialMedia Platform

A premium, modern social media platform designed for seamless sharing, rich animations, and high responsiveness. Built with **Node.js, Express, MongoDB, EJS, and Bootstrap**, this application features a sleek glassmorphism UI, real-time AJAX interactions, dark mode support, and an enterprise-grade **Resilient Dual-Mode Database Architecture**.

---

## ✨ Features

- **🎨 Premium Visuals & Glassmorphism UI**: High-fidelity modern styling with a sleek dark/light mode toggle that saves user preferences to `localStorage`.
- **✉️ Fully Functional Authentication**: Robust, race-condition-free user registration and login flows.
- **💬 Interactive Feed**: Create posts, leave comments, and like posts with dynamic, interactive CSS scaling animations.
- **👥 Follower System**: Follow or unfollow other creators to customize your community interactions.
- **⚡ AJAX-Powered Actions**: Likes, comments, and following/unfollowing operate asynchronously without annoying page reloads!
- **📢 Dynamic Toast Notifications**: Beautiful, smooth Bootstrap-powered toast notifications for instant success/error feedback on authentication and actions.

---

## 🛡️ Resilient Dual-Mode Database Architecture

To ensure 100% reliability and zero-configuration testing, the platform implements a **Smart Dual-Mode Connection Hook**:

```mermaid
graph TD
    A[Start Node Server] --> B{Try MongoDB Connection}
    B -- Successful Connection --> C[CONNECTED MODE]
    C --> D[Use Mongoose & Atlas Database]
    C --> E[Use MongoDB Store for Sessions]
    
    B -- Timeout / Blocked IP --> F[LOCAL SANDBOX MODE]
    F --> G[Use local db.json fallbacks via ES6 Proxy]
    F --> H[Use Express MemoryStore for Sessions]
```

### 1. Connected Mode (MongoDB Atlas)
- Boots up and connects directly to the MongoDB Atlas cluster configured in your `.env`.
- Persists user collections, posts, and comments in the cloud and uses standard `connect-mongodb-session` to secure user login session states.

### 2. Local Sandbox Mode (Auto-Fallback)
- **Zero-Setup Required**: If MongoDB Atlas times out or fails (e.g., due to IP Whitelisting limits, office firewall rules, or being offline), the server **automatically redirects to Local Sandbox Mode**.
- **Local File-Based DB**: Seamlessly redirects all CRUD commands dynamically via an ES6 Mongoose Proxy to a local file database (`db.json` in your project folder).
- **In-Memory Sessions**: Falls back to the Express in-memory session engine. You can immediately register, sign in, post, comment, and like **completely database-setup-free**!

---

## 📂 Project Structure

```
CodeAlpha_SocialMedia/
│
├── middleware/
│   └── auth.js             # Authentication checks (isLoggedIn, isGuest)
│
├── models/
│   ├── User.js             # User database model (Mongoose + ES6 Proxy)
│   ├── Post.js             # Post database model (Mongoose + ES6 Proxy)
│   ├── Comment.js          # Comment database model (Mongoose + ES6 Proxy)
│   └── mockModel.js        # High-fidelity JSON-file CRUD fallback engine
│
├── public/
│   ├── css/
│   │   └── style.css       # Custom styles, theme tokens, glassmorphism layouts
│   └── js/
│       └── main.js         # Client-side AJAX events, dark mode toggle, and URL toasts
│
├── routes/
│   ├── auth.js             # Secure user registration & login routes
│   ├── userRoutes.js       # User profile edit & follow/unfollow routes
│   └── postRoutes.js       # Feed, post creation, comments, & like toggles
│
├── views/
│   ├── auth/
│   │   ├── login.ejs       # Secure login page
│   │   └── register.ejs    # Unique registration page
│   ├── partials/
│   │   ├── header.ejs      # Toast containers, bootstrap links, and navbars
│   │   └── footer.ejs      # Dynamic client-side scripts
│   ├── index.ejs           # Main social media Feed
│   ├── editProfile.ejs     # User profile bio and picture edit portal
│   └── profile.ejs         # Profile stats, followers count, and personal posts
│
├── .env                    # Environment credentials
├── db.json                 # Auto-generated offline sandbox database
├── server.js               # Main application entry point
└── package.json            # Dependencies & startup scripts
```

---

## 🚀 Quick Start

### 1. Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed (v16+ recommended).

### 2. Install Dependencies
Navigate to the project root directory in your terminal and install the Node packages:
```bash
npm install
```

### 3. Environment Variables Setup
Create or update the `.env` file in the root directory:
```env
PORT=3000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/your-db
SESSION_SECRET=a_very_secret_session_encryption_key
```

### 4. Run the Server
Launch the application:
```bash
node server.js
```
The server will boot up:
- If MongoDB connects: `🔒 Run Status: [CONNECTED TO MONGODB ATLAS]`
- If MongoDB Atlas is blocked: `🔒 Run Status: [LOCAL SANDBOX MODE - ACTIVE]`

Open **[http://localhost:3000](http://localhost:3000)** in your browser and start exploring!

---

## 🛠️ Built With

- **Backend**: [Node.js](https://nodejs.org/) & [Express.js](https://expressjs.com/)
- **Database Wrapper**: [Mongoose](https://mongoosejs.com/)
- **Templating Engine**: [EJS (Embedded JavaScript Templates)](https://ejs.co/)
- **Frontend Framework**: [Bootstrap 5](https://getbootstrap.com/)
- **Icons**: [Font Awesome 6](https://fontawesome.com/)
