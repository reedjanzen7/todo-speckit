export default (sequelize, DataTypes) => {
  const List = sequelize.define(
    "list",
    {
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      tableName: "lists",
    }
  );

  return List;
};
