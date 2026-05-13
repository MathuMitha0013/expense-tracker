<?php
/**
 * Setup Script - Run this once to create the authentication tables
 * Access: http://localhost:8080/setup.php
 */

require_once 'db_config.php';

$pdo = getPDO();

echo "<h1>Setting up Database...</h1>";

try {
    // Create users table
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(50) UNIQUE NOT NULL,
            email VARCHAR(100) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    echo "<p>✓ Users table created</p>";
    
    // Create sessions table
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS sessions (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            token VARCHAR(255) UNIQUE NOT NULL,
            expires_at TIMESTAMP NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    echo "<p>✓ Sessions table created</p>";
    
    // Add user_id to expenses if not exists
    try {
        $pdo->exec("ALTER TABLE expenses ADD COLUMN user_id INT DEFAULT NULL");
        $pdo->exec("ALTER TABLE expenses ADD FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL");
        echo "<p>✓ Added user_id to expenses table</p>";
    } catch (Exception $e) {
        echo "<p>ℹ user_id column already exists or cannot be added</p>";
    }
    
    echo "<h2 style='color:green'>Setup Complete!</h2>";
    echo "<p>Now you can:</p>";
    echo "<ul>";
    echo "<li>Go to <a href='login.html'>login.html</a> to register and login</li>";
    echo "</ul>";
    
} catch (Exception $e) {
    echo "<p style='color:red'>Error: " . $e->getMessage() . "</p>";
}