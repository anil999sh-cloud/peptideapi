
require('dotenv').config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const http = require("http");

const { initSocket } = require("./config/socket");
const db  = require("./config/db");
const app = express();
app.set("trust proxy", 1);  // session store on live server working
// HTTP Server
const server = http.createServer(app);

// Initialize Socket.IO ONLY ONCE
const io = initSocket(server);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
//app.use(cors());
// CORS configuration
/* app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true
})); */

const allowedOrigins = [
    process.env.FRONTEND_URL,
    process.env.ADMIN_URL,
    process.env.LIVE_FRONTEND_URL,
    process.env.LIVE_FRONTEND_WWW_URL
].filter(Boolean);

app.use(cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization","description-type"]
}));


// Your existing session, flash, views and static setup
const session = require("express-session");
const flash = require("connect-flash");

const MySQLStore = require("express-mysql-session")(session);
/* app.use(session({
    secret: "mysecret",
    resave: false,
    saveUninitialized: true
})); */
// Session Store
const sessionStore = new MySQLStore({
    clearExpired: true,
    checkExpirationInterval: 900000,
    expiration: 24 * 60 * 60 * 1000, //24 hours
    createDatabaseTable: true
}, db.pool);

app.use(session({
    name: "peptide.sid",
    secret: process.env.SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 24 * 60 * 60 * 1000,
        httpOnly: true,
       // secure: true,
       // sameSite: "none"
        secure: false,
        sameSite: "lax"
    }
}));


// Initialize session once
app.use((req, res, next) => {
    if (!req.session.cartInitialized) {
        req.session.cartInitialized = true;

        req.session.save((err) => {
            if (err) {
                console.error("Session Save Error:", err);
                return next(err);
            }

            next();
        });
    } else {
        next();
    }
});
app.use(flash());

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(
    "/public",
    express.static(path.join(__dirname, "public"))
);

// Routes
const adminRoutes = require("./routes/adminRoutes");
const frontendRoutes = require("./routes/frontendRoutes");

app.use("/admin", adminRoutes);
app.use("/api", frontendRoutes);

// Start Server
server.listen(3000, () => {
    console.log("Server running on port 3000");
});

module.exports = { app, server, io };
