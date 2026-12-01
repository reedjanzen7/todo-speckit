import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleListOrNull, getAccessibleTodoOrNull } from "../authorization/authorization.js";

const Todo = db.todo;
const exports = {};

function parseId(value, res, label) {
  const id = parseInt(value, 10);
  if (Number.isNaN(id)) {
    res.status(400).send({ message: `${label} id must be a number.` });
    return null;
  }
  return id;
}

function readTitle(body) {
  return typeof body?.title === "string" ? body.title.trim() : "";
}

function rejectTitle(title, res) {
  if (!title) {
    res.status(400).send({ message: "Todo title is required." });
    return true;
  }

  if (title.length > 255) {
    res.status(400).send({ message: "Todo title must be 255 characters or fewer." });
    return true;
  }

  return false;
}

function readDueDate(body, res) {
  if (!Object.prototype.hasOwnProperty.call(body ?? {}, "dueDate")) {
    return { present: false };
  }

  if (body.dueDate === null) {
    return { present: true, value: null };
  }

  const value = typeof body.dueDate === "string" ? body.dueDate.trim() : body.dueDate;
  if (typeof value !== "string" || !isCalendarDate(value)) {
    res.status(400).send({ message: "Due date must be a valid date in YYYY-MM-DD format." });
    return { error: true };
  }

  return { present: true, value };
}

function isCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

exports.findAll = async (req, res) => {
  const listId = parseId(req.params.listId, res, "List");
  if (listId === null) {
    return undefined;
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);
    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    const todos = await Todo.findAll({
      where: { listId: list.id, userId: req.user.id },
      order: [
        ["completed", "ASC"],
        ["createdAt", "ASC"],
      ],
    });
    return res.send(todos);
  } catch (err) {
    logger.error(err.message);
    return res.status(500).send({ message: "Unable to retrieve todos." });
  }
};

exports.create = async (req, res) => {
  const listId = parseId(req.params.listId, res, "List");
  if (listId === null) {
    return undefined;
  }

  const title = readTitle(req.body);
  if (rejectTitle(title, res)) {
    return undefined;
  }

  const dueDate = readDueDate(req.body, res);
  if (dueDate.error) {
    return undefined;
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);
    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    const todo = await Todo.create({
      title,
      listId: list.id,
      userId: req.user.id,
      completed: false,
      dueDate: dueDate.present ? dueDate.value : null,
    });
    return res.status(201).send(todo);
  } catch (err) {
    logger.error(err.message);
    return res.status(500).send({ message: "Unable to create todo." });
  }
};

exports.update = async (req, res) => {
  const id = parseId(req.params.id, res, "Todo");
  if (id === null) {
    return undefined;
  }

  const hasTitle = Object.prototype.hasOwnProperty.call(req.body ?? {}, "title");
  const hasCompleted = Object.prototype.hasOwnProperty.call(req.body ?? {}, "completed");
  const dueDate = readDueDate(req.body, res);
  if (dueDate.error) {
    return undefined;
  }

  let title;

  if (hasTitle) {
    title = readTitle(req.body);
    if (rejectTitle(title, res)) {
      return undefined;
    }
  }

  if (hasCompleted && typeof req.body.completed !== "boolean") {
    return res.status(400).send({ message: "Completed must be true or false." });
  }

  if (!hasTitle && !hasCompleted && !dueDate.present) {
    return res.status(400).send({ message: "Todo title is required." });
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, id);
    if (!todo) {
      return res.status(404).send({ message: `Todo with id=${id} not found.` });
    }

    if (hasTitle) {
      todo.title = title;
    }
    if (hasCompleted) {
      todo.completed = req.body.completed;
    }
    if (dueDate.present) {
      todo.dueDate = dueDate.value;
    }
    await todo.save();
    return res.send(todo);
  } catch (err) {
    logger.error(err.message);
    return res.status(500).send({ message: "Unable to update todo." });
  }
};

exports.remove = async (req, res) => {
  const id = parseId(req.params.id, res, "Todo");
  if (id === null) {
    return undefined;
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, id);
    if (!todo) {
      return res.status(404).send({ message: `Todo with id=${id} not found.` });
    }

    await todo.destroy();
    return res.send({ message: "Todo deleted." });
  } catch (err) {
    logger.error(err.message);
    return res.status(500).send({ message: "Unable to delete todo." });
  }
};

export default exports;
