-- =====================================================================
-- Vacation Management System - MySQL Database Schema & Seed Export
-- Author: Yehuda Chachamov
-- Project: John Bryce Full Stack Project 03
-- =====================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `vacations_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `vacations_db`;

DROP TABLE IF EXISTS `likes`;
DROP TABLE IF EXISTS `vacations`;
DROP TABLE IF EXISTS `users`;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- Table: users
-- ---------------------------------------------------------------------
CREATE TABLE `users` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `first_name` VARCHAR(50) NOT NULL,
  `last_name` VARCHAR(50) NOT NULL,
  `email` VARCHAR(100) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Table: vacations
-- Note: image_name stores ONLY the filename with extension (e.g. rome.jpg)
-- ---------------------------------------------------------------------
CREATE TABLE `vacations` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `destination` VARCHAR(100) NOT NULL,
  `description` TEXT NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `price` DECIMAL(10, 2) NOT NULL,
  `image_name` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_vacations_start_date` (`start_date`),
  KEY `idx_vacations_date_range` (`start_date`, `end_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Table: likes
-- Composite PK guarantees a user can like each vacation at most once
-- ---------------------------------------------------------------------
CREATE TABLE `likes` (
  `user_id` INT NOT NULL,
  `vacation_id` INT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`, `vacation_id`),
  KEY `idx_likes_vacation_id` (`vacation_id`),
  CONSTRAINT `fk_likes_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_likes_vacation`
    FOREIGN KEY (`vacation_id`) REFERENCES `vacations` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Seed Data: users (Demo password for all seeded accounts: 123456)
-- ---------------------------------------------------------------------
INSERT INTO `users` (`id`, `first_name`, `last_name`, `email`, `password_hash`, `role`) VALUES
  (1, 'Yehuda', 'Chachamov', 'admin@vacations.com', '$2a$10$7IVOsUbWpDut6y75o7sy4.TcBbClR0Jc1MtqlOgsVFkF4CryTToeC', 'admin'),
  (2, 'Dana', 'Levi', 'user@vacations.com', '$2a$10$7IVOsUbWpDut6y75o7sy4.TcBbClR0Jc1MtqlOgsVFkF4CryTToeC', 'user'),
  (3, 'Noam', 'Cohen', 'noam@vacations.com', '$2a$10$7IVOsUbWpDut6y75o7sy4.TcBbClR0Jc1MtqlOgsVFkF4CryTToeC', 'user'),
  (4, 'Maya', 'Katz', 'maya@vacations.com', '$2a$10$7IVOsUbWpDut6y75o7sy4.TcBbClR0Jc1MtqlOgsVFkF4CryTToeC', 'user'),
  (5, 'Omer', 'Mizrahi', 'omer@vacations.com', '$2a$10$7IVOsUbWpDut6y75o7sy4.TcBbClR0Jc1MtqlOgsVFkF4CryTToeC', 'user');

-- ---------------------------------------------------------------------
-- Seed Data: vacations (15 authentic vacations: past, active, upcoming)
-- ---------------------------------------------------------------------
INSERT INTO `vacations` (`id`, `destination`, `description`, `start_date`, `end_date`, `price`, `image_name`) VALUES
  (1, 'Santorini, Greece', 'Experience iconic whitewashed cliffside villages overlooking the deep blue Aegean caldera. Enjoy sunset catamaran cruises, volcanic black-sand beaches, and boutique winery tastings in Oia and Fira.', '2026-09-10', '2026-09-18', 1480.00, 'santorini.jpg'),
  (2, 'Lisbon, Portugal', 'Wander through sunlit cobblestone hills, ride vintage yellow trams through Alfama, savor fresh pasteis de nata in Belem, and take a scenic coastal day trip to the fairy-tale palaces of Sintra.', '2026-10-05', '2026-10-12', 1120.00, 'lisbon.jpg'),
  (3, 'Swiss Alps, Switzerland', 'Unwind in an alpine winter wonderland featuring panoramic glacier train rides, world-class ski slopes in Zermatt, thermal mountain spas, and cozy Swiss fondue evenings beneath the Matterhorn.', '2026-12-10', '2027-02-20', 2890.00, 'swiss-alps.jpg'),
  (4, 'Phuket, Thailand', 'Trade winter coats for turquoise Andaman waters, limestone karst islands in Phang Nga Bay, beachfront Thai massages, vibrant night markets, and luxury palm-fringed resorts.', '2026-12-14', '2027-02-15', 1750.00, 'phuket.jpg'),
  (5, 'Maldives', 'Stay in a private overwater bungalow surrounded by crystal-clear coral lagoons. Snorkel alongside manta rays, dine under the stars on a private sandbank, and enjoy complete tropical serenity.', '2026-12-18', '2027-02-28', 4250.00, 'maldives.jpg'),
  (6, 'Rome, Italy', 'Create a dream vacation of artistic wonders and historic gems punctuated by top-notch dining in trattorias. Tour the Colosseum, Roman Forum, Pantheon, and Vatican Museums before tossing a coin into Trevi Fountain.', '2027-03-10', '2027-03-18', 1931.00, 'rome.jpg'),
  (7, 'Paris, France', 'Stroll along the Seine, admire masterpieces at the Louvre and Musee d''Orsay, ascend the Eiffel Tower at dusk, and indulge in artisanal patisseries across Montmartre and Le Marais.', '2027-04-04', '2027-04-11', 2150.00, 'paris.jpg'),
  (8, 'Tokyo, Japan', 'Discover cherry blossom parks, ancient shrines in Asakusa, neon-lit streets of Shibuya and Shinjuku, world-renowned sushi counters, and a scenic bullet-train excursion to Mount Fuji.', '2027-04-18', '2027-04-29', 3490.00, 'tokyo.jpg'),
  (9, 'Rhodes, Greece', 'Take a break and enjoy a cocktail by the sea on a Rhodes getaway. Explore the UNESCO-listed Medieval Old Town, relax at Pefkos and Anthony Quinn bays, and visit the whitewashed acropolis of Lindos.', '2027-05-08', '2027-05-16', 890.00, 'rhodes.jpg'),
  (10, 'Amsterdam, Netherlands', 'Cruise along tree-lined 17th-century canals, cycle past blooming tulip gardens, visit the Van Gogh Museum and Rijksmuseum, and explore charming Jordaan cafes and boutiques.', '2027-05-22', '2027-05-28', 1540.00, 'amsterdam.jpg'),
  (11, 'Barcelona, Spain', 'Immerse yourself in Gaudi''s architectural marvels from Sagrada Familia to Park Guell, relax on Barceloneta Beach, and enjoy lively tapas bars throughout the historic Gothic Quarter.', '2027-06-07', '2027-06-14', 1680.00, 'barcelona.jpg'),
  (12, 'Corfu, Greece', 'There is nothing more relaxing than an Ionian island escape in Corfu. Swim in emerald coves around Paleokastritsa, stroll Venetian arcades in Old Corfu Town, and dine at waterfront tavernas.', '2027-06-20', '2027-06-28', 1290.00, 'corfu.jpg'),
  (13, 'Lahaina, Hawaii', 'Relax by the Pacific Ocean on a Maui vacation. Golden sands along Kaanapali Beach, whale-watching boat excursions, lush coastal drives, and unforgettable Hawaiian sunsets await.', '2027-07-12', '2027-07-22', 3190.00, 'lahaina.jpg'),
  (14, 'Hilo, Hawaii', 'Put a spring in your step on the Big Island''s lush eastern coast. Discover Rainbow Falls, black-sand turtle beaches, tropical botanical gardens, and dramatic landscapes at Hawaii Volcanoes National Park.', '2027-08-03', '2027-08-13', 2950.00, 'hilo.jpg'),
  (15, 'Montego Bay, Jamaica', 'Fly into tropical bliss with powdery white-sand beaches at Doctor''s Cave, bamboo rafting down the Martha Brae River, vibrant reggae culture, and authentic Caribbean jerk cuisine.', '2027-09-05', '2027-09-14', 2340.00, 'montego-bay.jpg');

-- ---------------------------------------------------------------------
-- Seed Data: likes (Only regular users IDs 2..5; Admin ID 1 never likes)
-- ---------------------------------------------------------------------
INSERT INTO `likes` (`user_id`, `vacation_id`) VALUES
  (2, 1), (3, 1), (4, 1),
  (2, 2),
  (2, 3), (3, 3), (4, 3), (5, 3),
  (3, 4), (5, 4),
  (2, 5), (3, 5), (4, 5), (5, 5),
  (2, 6), (3, 6), (4, 6),
  (2, 7), (4, 7), (5, 7),
  (2, 8), (3, 8), (4, 8), (5, 8),
  (2, 9), (5, 9),
  (3, 10),
  (2, 11), (3, 11), (5, 11),
  (2, 12), (4, 12),
  (3, 13), (4, 13), (5, 13),
  (2, 14), (3, 14),
  (4, 15);
