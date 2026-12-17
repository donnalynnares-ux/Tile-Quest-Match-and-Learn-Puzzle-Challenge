module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Question',
    {
      question_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      set_id: { type: DataTypes.INTEGER, allowNull: false },
      question_text: { type: DataTypes.TEXT, allowNull: false },
      answer: { type: DataTypes.STRING(255), allowNull: false },
    },
    { tableName: 'questions', timestamps: true, createdAt: 'created_at', updatedAt: false }
  );
