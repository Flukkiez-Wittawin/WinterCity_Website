const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define('Item', {
    id      : { type: DataTypes.INTEGER.UNSIGNED, primaryKey:true, autoIncrement:true },
    name    : { type: DataTypes.STRING,  allowNull:false },
    price   : { type: DataTypes.INTEGER, allowNull:false },
    img_url : { type: DataTypes.TEXT('long'),  allowNull:false },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },{
    tableName : 'item_purchase',
    timestamps: false,
  });
