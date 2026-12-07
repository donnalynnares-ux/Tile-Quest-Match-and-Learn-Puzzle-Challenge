module.exports = (sequelize, DataTypes) => {
  const Player = sequelize.define(
    'Player',
    {
      player_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      session_id: { type: DataTypes.INTEGER, allowNull: true },
      user_id: { type: DataTypes.INTEGER, allowNull: true },
      nickname: { type: DataTypes.STRING(24), allowNull: true },
      score: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      last_seen_at: { type: DataTypes.DATE, allowNull: true },
    },
    { tableName: 'players', timestamps: false }
  );

  return Player;
};
