// models/wallet.js
const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define('Wallet', {
    id:       { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id:  { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    balance:  { type: DataTypes.INTEGER, defaultValue: 0 },
  }, {
    tableName:  'wallets',
    createdAt:  false,
    updatedAt:  'updated_at',
  });
