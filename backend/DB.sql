CREATE DATABASE IF NOT EXISTS `WinterCity_Website` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE `WinterCity_Website`;

-- 1. Table: user_register
CREATE TABLE IF NOT EXISTS `user_register` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `discord_id` varchar(255) DEFAULT NULL,
  `steam_id` varchar(255) DEFAULT NULL,
  `username` varchar(255) NOT NULL,
  `avatar_url` text,
  `role` varchar(50) DEFAULT 'USER',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `u_discord_id` (`discord_id`),
  UNIQUE KEY `u_steam_id` (`steam_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Table: wallets
CREATE TABLE IF NOT EXISTS `wallets` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned NOT NULL,
  `balance` int DEFAULT 0,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `wallet_user_fk` (`user_id`),
  CONSTRAINT `wallet_user_fk` FOREIGN KEY (`user_id`) REFERENCES `user_register`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Table: item_purchase
CREATE TABLE IF NOT EXISTS `item_purchase` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `price` int NOT NULL,
  `img_url` LONGTEXT NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Table: purchases
CREATE TABLE IF NOT EXISTS `purchases` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned DEFAULT NULL,
  `amount` int DEFAULT NULL,
  `ref` varchar(255) DEFAULT NULL,
  `item_name` varchar(255) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `purchase_user_fk` (`user_id`),
  CONSTRAINT `purchase_user_fk` FOREIGN KEY (`user_id`) REFERENCES `user_register`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Table: owned_items
CREATE TABLE IF NOT EXISTS `owned_items` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned NOT NULL,
  `item_id` int unsigned NOT NULL,
  `qty` int unsigned DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `is_get` int DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `u_user_item` (`user_id`,`item_id`),
  KEY `owned_item_item_fk` (`item_id`),
  CONSTRAINT `owned_item_user_fk` FOREIGN KEY (`user_id`) REFERENCES `user_register` (`id`) ON DELETE CASCADE,
  CONSTRAINT `owned_items_ibfk_1` FOREIGN KEY (`item_id`) REFERENCES `item_purchase` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Table: transactions
CREATE TABLE IF NOT EXISTS `transactions` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned NOT NULL,
  `omise_transaction_id` varchar(255) DEFAULT NULL,
  `amount` int DEFAULT NULL,
  `status` varchar(255) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `u_omise_txn_id` (`omise_transaction_id`),
  KEY `transaction_user_fk` (`user_id`),
  CONSTRAINT `transaction_user_fk` FOREIGN KEY (`user_id`) REFERENCES `user_register`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Table: wallet_events
CREATE TABLE IF NOT EXISTS `wallet_events` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned NOT NULL,
  `kind` enum('topup','spend') NOT NULL,
  `amount` int NOT NULL,
  `note` varchar(255) DEFAULT NULL,
  `ref` varchar(255) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `wallet_event_user_fk` (`user_id`),
  CONSTRAINT `wallet_event_user_fk` FOREIGN KEY (`user_id`) REFERENCES `user_register`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;