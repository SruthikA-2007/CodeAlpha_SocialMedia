// Middleware to check if the user is authenticated
module.exports = {
    // Redirect to login if user is not logged in
    isLoggedIn: (req, res, next) => {
        if (req.session.user) {
            return next();
        }
        res.redirect('/auth/login');
    },
    // Redirect to home if user is already logged in (for login/register pages)
    isGuest: (req, res, next) => {
        if (!req.session.user) {
            return next();
        }
        console.log(`isGuest blocking access for user: ${req.session.user.username}`);
        res.redirect('/');
    }
};
