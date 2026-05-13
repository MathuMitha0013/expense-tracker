<?php
require_once 'db_config.php';

$pdo = getPDO();

// Sample expense data
$expenses = [
    ['title' => 'Grocery Shopping', 'amount' => 2500, 'category' => 'Food', 'date' => '2026-05-06'],
    ['title' => 'Uber Ride', 'amount' => 450, 'category' => 'Transport', 'date' => '2026-05-05'],
    ['title' => 'Medicine', 'amount' => 320, 'category' => 'Health', 'date' => '2026-05-04'],
    ['title' => 'New Shirt', 'amount' => 1200, 'category' => 'Shopping', 'date' => '2026-05-03'],
    ['title' => 'Movie Tickets', 'amount' => 600, 'category' => 'Entertainment', 'date' => '2026-05-02'],
    ['title' => 'Electricity Bill', 'amount' => 1800, 'category' => 'Utilities', 'date' => '2026-05-01'],
    ['title' => 'Coffee', 'amount' => 150, 'category' => 'Food', 'date' => '2026-05-01'],
    ['title' => 'Petrol', 'amount' => 1000, 'category' => 'Transport', 'date' => '2026-04-30'],
    ['title' => 'Doctor Visit', 'amount' => 500, 'category' => 'Health', 'date' => '2026-04-29'],
    ['title' => 'Snacks', 'amount' => 200, 'category' => 'Food', 'date' => '2026-04-28'],
];

$stmt = $pdo->prepare("INSERT INTO expenses (title, amount, category, date_created) VALUES (?, ?, ?, ?)");

foreach ($expenses as $expense) {
    $stmt->execute([$expense['title'], $expense['amount'], $expense['category'], $expense['date']]);
    echo "Inserted: " . $expense['title'] . " - ₹" . $expense['amount'] . "\n";
}

echo "\n✅ Sample data inserted successfully!";