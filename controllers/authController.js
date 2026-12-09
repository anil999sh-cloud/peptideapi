const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
const PageModel = require("../models/pageModel");
const commonModel = require("../models/commonModel");
 
const login = async (req, res) => {
  try {
    const { username, password } = req.body;
/*  return res.json({
      success: username,
      password: password,
    }); */

    
    // Validation
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Username and password are required",
      });
    }

    // Find user
    const [users] = await db.query(
      "SELECT * FROM admin WHERE username = ? LIMIT 1",
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password",
      });
    }

    const user = users[0];

    // Check password
const hashedPassword = crypto
    .createHash("md5")
    .update(password)
    .digest("hex");

/*  return res.json({
      success: users,
      password: hashedPassword,
    }); */
const passwordMatch = hashedPassword === user.password;

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password",
      });
    }

    // Create JWT token
    const jwtSecret = process.env.JWT_SECRET || "dev_jwt_secret_key";

    if (!process.env.JWT_SECRET) {
      console.warn("JWT_SECRET is not set. Using fallback development secret.");
    }

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
      },
      jwtSecret,
      {
        expiresIn: "1d",
      }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token: token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
      },
    });
  } catch (error) {
    console.error("Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = {
  login,
};