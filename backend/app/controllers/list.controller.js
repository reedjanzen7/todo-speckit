import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleListOrNull } from "../authorization/authorization.js";

const List = db.list;
const exports = {};

function readName(body) {
  return typeof body?.name === "string" ? body.name.trim() : "";
}

function rejectName(name, res) {
  if (!name) {
    res.status(400).send({ message: "List name is required." });
    return true;
  }

  if (name.length > 100) {
    res.status(400).send({ message: "List name must be 100 characters or fewer." });
    return true;
  }

  return false;
}

function parseListId(req, res) {
  const id = parseInt(req.params.listId, 10);
  if (Number.isNaN(id)) {
    res.status(400).send({ message: "List id must be a number." });
    return null;
  }
  return id;
}

exports.findAll = async (req, res) => {
  try {
    const lists = await List.findAll({
      where: { userId: req.user.id },
      order: [["name", "ASC"]],
    });
    return res.send(lists);
  } catch (err) {
    logger.error(err.message);
    return res.status(500).send({ message: "Unable to retrieve lists." });
  }
};

exports.create = async (req, res) => {
  const name = readName(req.body);
  if (rejectName(name, res)) {
    return undefined;
  }

  try {
    const list = await List.create({ name, userId: req.user.id });
    return res.status(201).send(list);
  } catch (err) {
    logger.error(err.message);
    return res.status(500).send({ message: "Unable to create list." });
  }
};

exports.update = async (req, res) => {
  const id = parseListId(req, res);
  if (id === null) {
    return undefined;
  }

  const name = readName(req.body);
  if (rejectName(name, res)) {
    return undefined;
  }

  try {
    const list = await getAccessibleListOrNull(req, id);
    if (!list) {
      return res.status(404).send({ message: `List with id=${id} not found.` });
    }

    list.name = name;
    await list.save();
    return res.send(list);
  } catch (err) {
    logger.error(err.message);
    return res.status(500).send({ message: "Unable to rename list." });
  }
};

exports.remove = async (req, res) => {
  const id = parseListId(req, res);
  if (id === null) {
    return undefined;
  }

  try {
    const list = await getAccessibleListOrNull(req, id);
    if (!list) {
      return res.status(404).send({ message: `List with id=${id} not found.` });
    }

    await list.destroy();
    return res.send({ message: "List deleted." });
  } catch (err) {
    logger.error(err.message);
    return res.status(500).send({ message: "Unable to delete list." });
  }
};

export default exports;
