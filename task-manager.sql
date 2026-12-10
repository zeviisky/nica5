-- MySQL database for Nica's Personal Task and Deadline Manager
-- Import this file in phpMyAdmin or run it in MySQL.

CREATE DATABASE IF NOT EXISTS nica_task_manager
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nica_task_manager;

CREATE TABLE IF NOT EXISTS tasks (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    title VARCHAR(100) NOT NULL,
    description TEXT NULL,
    due_date DATETIME NOT NULL,
    priority ENUM('Low', 'Medium', 'High') NOT NULL DEFAULT 'Medium',
    category ENUM('School', 'Personal', 'Work', 'Others') NOT NULL DEFAULT 'School',
    repeat_type ENUM('none', 'daily', 'weekly', 'monthly') NOT NULL DEFAULT 'none',
    reminder_minutes INT NOT NULL DEFAULT -1,
    is_completed TINYINT(1) NOT NULL DEFAULT 0,
    completed_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_tasks_due_date (due_date),
    INDEX idx_tasks_status_due (is_completed, due_date),
    INDEX idx_tasks_category (category),
    INDEX idx_tasks_priority (priority)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS task_history (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    task_id INT UNSIGNED NULL,
    task_title VARCHAR(100) NOT NULL,
    action ENUM('created', 'updated', 'completed', 'reopened', 'deleted') NOT NULL,
    action_details TEXT NULL,
    action_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_history_task_id (task_id),
    INDEX idx_history_action_at (action_at),
    CONSTRAINT fk_task_history_task
      FOREIGN KEY (task_id) REFERENCES tasks(id)
      ON DELETE SET NULL
) ENGINE=InnoDB;
