export default (sequelize, DataTypes) => {
  const Session = sequelize.define(
    "session",
    {
      token: {
        type: DataTypes.STRING(512),
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      expirationDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      tableName: "sessions",
    }
  );

  return Session;
};
