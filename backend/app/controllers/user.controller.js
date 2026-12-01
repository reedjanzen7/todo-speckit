import bcrypt from "bcryptjs";
import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleUserOrNull } from "../authorization/authorization.js";

const User = db.user;
const { Op } = db.Sequelize;
const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const exports = {};

function parseUserId(req, res) {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    res.status(400).send({ message: "User id must be a number." });
    return null;
  }
  return id;
}

exports.findOne = async (req, res) => {
  const id = parseUserId(req, res);
  if (id === null) {
    return undefined;
  }

  try {
    const user = await getAccessibleUserOrNull(req, id);
    if (!user) {
      return res.status(404).send({ message: `User with id=${id} not found.` });
    }
    return res.send(user);
  } catch (err) {
    logger.error(err.message);
    return res.status(500).send({ message: "Unable to retrieve profile." });
  }
};

exports.update = async (req, res) => {
  const id = parseUserId(req, res);
  if (id === null) {
    return undefined;
  }

  const body = req.body ?? {};
  const providedPassword = typeof body.password === "string" ? body.password : null;
  const wantsPasswordChange = providedPassword !== null && providedPassword !== "";

  if (wantsPasswordChange && providedPassword.trim().length < 8) {
    return res.status(400).send({ message: "Password must be at least 8 characters." });
  }

  const fName = body.fName?.trim() ?? "";
  const lName = body.lName?.trim() ?? "";
  const email = body.email?.trim() ?? "";
  const username = body.username?.trim().toLowerCase() ?? "";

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

  try {
    const user = await getAccessibleUserOrNull(req, id);
    if (!user) {
      return res.status(404).send({ message: `User with id=${id} not found.` });
    }

    const usernameTaken = await User.findOne({
      where: { username, id: { [Op.ne]: user.id } },
    });
    if (usernameTaken) {
      return res.status(400).send({ message: "Username is already taken." });
    }

    const emailTaken = await User.findOne({
      where: { email, id: { [Op.ne]: user.id } },
    });
    if (emailTaken) {
      return res.status(400).send({ message: "Email is already registered." });
    }

    const stored = await User.unscoped().findByPk(user.id);
    stored.fName = fName;
    stored.lName = lName;
    stored.email = email;
    stored.username = username;
    if (wantsPasswordChange) {
      stored.password = await bcrypt.hash(providedPassword, SALT_ROUNDS);
    }
    await stored.save();

    const fresh = await User.findByPk(user.id);
    return res.send(fresh);
  } catch (err) {
    logger.error(err.message);
    return res.status(500).send({ message: "Unable to update profile." });
  }
};

export default exports;
