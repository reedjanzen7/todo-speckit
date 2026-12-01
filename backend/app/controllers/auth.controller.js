import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "../models/index.js";
import logger from "../config/logger.js";
import authConfig from "../config/auth.config.js";

const User = db.user;
const Session = db.session;
const { Op } = db.Sequelize;

const SALT_ROUNDS = 10;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const exports = {};

function publicUser(user, token) {
  return {
    userId: user.id,
    username: user.username,
    email: user.email,
    fName: user.fName,
    lName: user.lName,
    role: user.role,
    token,
  };
}

async function issueSession(user) {
  const existing = await Session.findOne({
    where: {
      userId: user.id,
      expirationDate: { [Op.gt]: new Date() },
    },
  });

  if (existing?.token) {
    return existing.token;
  }

  const token = jwt.sign({ id: user.id }, authConfig.secret, { expiresIn: 86400 });
  const expirationDate = new Date(Date.now() + SESSION_TTL_MS);

  await Session.create({
    token,
    email: user.email,
    expirationDate,
    userId: user.id,
  });

  return token;
}

exports.register = async (req, res) => {
  const fName = req.body.fName?.trim() ?? "";
  const lName = req.body.lName?.trim() ?? "";
  const email = req.body.email?.trim() ?? "";
  const username = req.body.username?.trim().toLowerCase() ?? "";
  const password = typeof req.body.password === "string" ? req.body.password : "";

  if (!fName) {
    return res.status(400).send({ message: "First name is required." });
  }

  if (!lName) {
    return res.status(400).send({ message: "Last name is required." });
  }

  if (!email) {
    return res.status(400).send({ message: "Email is required." });
  }

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).send({ message: "Enter a valid email address." });
  }

  if (!username) {
    return res.status(400).send({ message: "Username is required." });
  }

  if (password.trim().length < 8) {
    return res.status(400).send({ message: "Password must be at least 8 characters." });
  }

  try {
    const usernameTaken = await User.findOne({ where: { username } });
    if (usernameTaken) {
      return res.status(400).send({ message: "Username is already taken." });
    }

    const emailTaken = await User.findOne({ where: { email } });
    if (emailTaken) {
      return res.status(400).send({ message: "Email is already registered." });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({
      fName,
      lName,
      email,
      username,
      password: hashedPassword,
    });

    const token = await issueSession(user);
    return res.status(201).send(publicUser(user, token));
  } catch (err) {
    if (err.name === "SequelizeUniqueConstraintError") {
      const field = err.errors?.[0]?.path;
      const message =
        field === "email" ? "Email is already registered." : "Username is already taken.";
      return res.status(400).send({ message });
    }

    logger.error(err.message);
    return res.status(500).send({ message: "Unable to create account." });
  }
};

exports.login = async (req, res) => {
  const username = req.body.username?.trim().toLowerCase() ?? "";
  const password = typeof req.body.password === "string" ? req.body.password : "";

  if (!username) {
    return res.status(400).send({ message: "Username is required." });
  }

  if (!password.trim()) {
    return res.status(400).send({ message: "Password is required." });
  }

  try {
    const user = await User.unscoped().findOne({ where: { username } });
    const passwordMatches = user ? await bcrypt.compare(password, user.password) : false;

    if (!user || !passwordMatches) {
      return res.status(401).send({ message: "Invalid username or password." });
    }

    const token = await issueSession(user);
    return res.send(publicUser(user, token));
  } catch (err) {
    logger.error(err.message);
    return res.status(500).send({ message: "Unable to sign in." });
  }
};

exports.logout = async (req, res) => {
  const token = (req.headers.authorization || "").split(" ")[1];

  try {
    await Session.destroy({ where: { token } });
    return res.send({ message: "Signed out." });
  } catch (err) {
    logger.error(err.message);
    return res.status(500).send({ message: "Unable to sign out." });
  }
};

export default exports;
