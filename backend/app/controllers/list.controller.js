import db from "../models/index.js";
import logger from "../config/logger.js";

const List = db.list;
const exports = {};

exports.findAll = async (req, res) => {
  try {
    const lists = await List.findAll({
      where: { userId: req.user.id },
    });
    return res.send(lists);
  } catch (err) {
    logger.error(err.message);
    return res.status(500).send({ message: "Unable to retrieve lists." });
  }
};

export default exports;
