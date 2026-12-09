const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../../config/db");
const commonModel = require("../../models/commonModel");


const login = async (req, res) => {
  try {
    const { username, password } = req.body;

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
 //return res.status(200).json(user);
    // Existing MD5 password verification
    const hashedPassword = crypto
      .createHash("md5")
      .update(password)
      .digest("hex");

    const passwordMatch = hashedPassword === user.password;

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password",
      });
    }

    // JWT Secret
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET is missing");
    }

    // Generate secure JWT
    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: "admin",
      },
      jwtSecret,
      {
        expiresIn: "1d",
        issuer: "aftechnologiesweb",
        audience: "aftech-admin",
        algorithm: "HS256",
      }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token: token,
      expiresIn: 900,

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