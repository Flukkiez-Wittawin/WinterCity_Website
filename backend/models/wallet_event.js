const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define('WalletEvent', {
    id        : { type: DataTypes.INTEGER.UNSIGNED, autoIncrement:true, primaryKey:true },
    user_id   : { type: DataTypes.INTEGER.UNSIGNED, allowNull:false },
    kind      : { type: DataTypes.ENUM('topup','spend'), allowNull:false },
    amount    : { type: DataTypes.INTEGER, allowNull:false },      // +points or –points
    note      : { type: DataTypes.STRING },                        // “PromptPay 200฿” / “Bought XYZ”
    ref       : { type: DataTypes.STRING },                        // Omise charge id, item id …
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  }, {
    tableName : 'wallet_events',
    underscored: true,
    updatedAt  : false,
  });
