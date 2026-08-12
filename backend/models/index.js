// models/index.js
const { Sequelize } = require('sequelize');

// ⚙️  ปรับ user/pass/port ให้ตรงเครื่องคุณ
const sequelize = new Sequelize('WinterCity_Website', 'root', '', {
  host: 'localhost',
  port: 3306,          // ถ้าใช้ 3307 เปลี่ยนตรงนี้
  dialect: 'mysql',
  logging: false,
});

// ----- โหลดโมเดล -----
const OwnedItem = require('./owned_item')(sequelize);
const User = require('./user_register')(sequelize);
const Wallet = require('./wallet')(sequelize);
const Transaction = require('./transaction')(sequelize);
const Purchase = require('./purchase')(sequelize);
const Item = require('./item_purchase')(sequelize);
const WalletEvent = require('./wallet_event')(sequelize);

// ----- Associations -----
// 1-1  User ▸ Wallet
User.hasOne(Wallet, { foreignKey: 'user_id', onDelete: 'CASCADE' });
Wallet.belongsTo(User, { foreignKey: 'user_id' });
// 1-N  User ▸ Transaction
User.hasMany(Transaction, { foreignKey: 'user_id', onDelete: 'CASCADE' });
Transaction.belongsTo(User, { foreignKey: 'user_id' });
// 1-N  User ▸ Purchase
User.hasMany(Purchase, { foreignKey: 'user_id', onDelete: 'CASCADE' });
Purchase.belongsTo(User, { foreignKey: 'user_id' });

User.hasMany(WalletEvent, { foreignKey: 'user_id', onDelete: 'CASCADE' });
WalletEvent.belongsTo(User, { foreignKey: 'user_id' });

Item.hasMany(OwnedItem, { foreignKey: 'item_id' });
OwnedItem.belongsTo(Item, { foreignKey: 'item_id' });
// export ทั้ง instance และโมเดลให้ไฟล์อื่นใช้
module.exports = {
  sequelize,
  User,
  Wallet,
  Transaction,
  Purchase,
  Item,
  WalletEvent,
  OwnedItem
};
