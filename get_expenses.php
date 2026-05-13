<?php
header('Content-Type: application/json');
require_once 'db_config.php';

$pdo  = getPDO();
$rows = $pdo->query(
    'SELECT id, title, amount, category, date_created
       FROM expenses
      ORDER BY date_created DESC, id DESC'
)->fetchAll();

$total = array_reduce($rows, fn($carry, $row) => $carry + (float)$row['amount'], 0.0);

echo json_encode([
    'success'  => true,
    'expenses' => $rows,
    'total'    => round($total, 2)
]);