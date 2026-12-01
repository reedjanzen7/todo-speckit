import db from "../app/models/index.js";

/** Drop and recreate tables so each test starts from an empty schema. */
export const syncTestDatabase = async () => {
  await db.sequelize.sync({ force: true });
};

export const validRegistration = {
  fName: "Jane",
  lName: "Doe",
  email: "jdoe@example.com",
  username: "jdoe",
  password: "password123",
};
