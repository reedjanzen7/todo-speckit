import db from "../models/index.js";
import logger from "../config/logger.js";

const Session = db.session;
const User = db.user;
const List = db.list;
const Todo = db.todo;

/**
 * Resolve Authorization: Bearer <token> to exactly one user.
 * Sets req.user = { id, role } or responds 401.
 */
export async function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token?.trim()) {
    return res.status(401).send({ message: "Unauthorized! No token provided." });
  }

  try {
    const session = await Session.findOne({
      where: { token: token.trim() },
      include: [{ model: User }],
    });

    const expired = !session || new Date(session.expirationDate).getTime() < Date.now();

    if (expired || !session.user) {
      return res.status(401).send({ message: "Unauthorized! Invalid or expired session." });
    }

    req.user = { id: session.user.id, role: session.user.role };
    return next();
  } catch (err) {
    logger.error(err.message);
    return res.status(401).send({ message: "Unauthorized! Invalid or expired session." });
  }
}

export async function getAccessibleListOrNull(req, listId) {
  const row = await List.findOne({ where: { id: listId, userId: req.user.id } });
  return row ?? null;
}

export async function getAccessibleTodoOrNull(req, todoId) {
  const row = await Todo.findOne({ where: { id: todoId, userId: req.user.id } });
  return row ?? null;
}

export async function getAccessibleUserOrNull(req, userId) {
  if (Number(userId) !== Number(req.user.id)) {
    return null;
  }

  const row = await User.findByPk(userId);
  return row ?? null;
}

export function requireAdmin(req, res, next) {
  if (req.user?.role === "admin" || req.user?.role === "superadmin") {
    return next();
  }

  return res.status(403).send({ message: "Require Admin Role!" });
}

export function requireSuperAdmin(req, res, next) {
  if (req.user?.role === "superadmin") {
    return next();
  }

  return res.status(403).send({ message: "Require Super Admin Role!" });
}
