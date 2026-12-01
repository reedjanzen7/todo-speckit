export default (sequelize, DataTypes) => {
  const User = sequelize.define(
    "user",
    {
      fName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      lName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      username: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
        set(value) {
          this.setDataValue("username", String(value ?? "").trim().toLowerCase());
        },
      },
      password: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      role: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "worker",
      },
    },
    {
      tableName: "users",
      defaultScope: {
        attributes: { exclude: ["password"] },
      },
    }
  );

  return User;
};
