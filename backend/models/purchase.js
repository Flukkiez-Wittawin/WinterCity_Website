const { DataTypes } = require('sequelize');
module.exports = (sequelize) =>
  sequelize.define('Purchase', {
    id        : { type: DataTypes.INTEGER.UNSIGNED, primaryKey:true, autoIncrement:true },
    user_id   : DataTypes.INTEGER.UNSIGNED,
    amount    : DataTypes.INTEGER,           
    ref       : { type: DataTypes.STRING},
    item_name : DataTypes.STRING     
  },{
    tableName  : 'purchases',
    underscored: true,
    createdAt  : 'created_at',
    updatedAt  : false,
  });
