const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define('OwnedItem', {
    id      : { type:DataTypes.INTEGER.UNSIGNED, autoIncrement:true, primaryKey:true },
    user_id : { type:DataTypes.INTEGER.UNSIGNED, allowNull:false },
    item_id : { type:DataTypes.INTEGER.UNSIGNED, allowNull:false },
    qty     : { type:DataTypes.INTEGER.UNSIGNED, defaultValue:1 }
  },{
    tableName :'owned_items',
    createdAt :'created_at',
    updatedAt :false,
    indexes   :[{ unique:true, fields:['user_id','item_id'], name:'u_user_item' }]
  });
