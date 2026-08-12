// models/user.js
const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define('User', {
    id:         { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    discord_id: { type: DataTypes.STRING, unique: 'u_discord_id' },
    steam_id:   { type: DataTypes.STRING, unique: 'u_steam_id' },
    username:   { type: DataTypes.STRING, allowNull: false },
    avatar_url: { type: DataTypes.TEXT },
    role:       { type: DataTypes.STRING, defaultValue: 'USER' },
  }, {
    tableName:  'user_register',
    createdAt:  'created_at',
    updatedAt:  false,
  });
