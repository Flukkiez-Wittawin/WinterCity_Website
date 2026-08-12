// models/transaction.js
const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define('Transaction', {
    id:       { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id:  { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    omise_transaction_id: { type: DataTypes.STRING, unique: 'u_omise_txn_id' },
    amount:   { type: DataTypes.INTEGER },
    status:   { type: DataTypes.STRING },
  }, {
    tableName:  'transactions',
    createdAt:  'created_at',
    updatedAt:  false,
  });
