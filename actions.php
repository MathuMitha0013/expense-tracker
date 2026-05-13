<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once 'db_config.php';

$pdo = getPDO();

/* ── DELETE ────────────────────────────────────────────── */
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['delete_id'])) {
    $id = filter_var($_GET['delete_id'], FILTER_VALIDATE_INT);
    if (!$id || $id < 1) {
        echo json_encode(['success' => false, 'message' => 'Invalid ID.']);
        exit;
    }
    $stmt = $pdo->prepare('DELETE FROM expenses WHERE id = ?');
    $stmt->execute([$id]);
    echo json_encode([
        'success' => (bool)$stmt->rowCount(),
        'message' => $stmt->rowCount() ? 'Expense deleted.' : 'Record not found.'
    ]);
    exit;
}

/* ── EDIT ───────────────────────────────────────────────── */
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['id'])) {
    $id       = filter_var($_POST['id'], FILTER_VALIDATE_INT);
    $title    = trim($_POST['title'] ?? '');
    $amount   = $_POST['amount'] ?? '';
    $category = trim($_POST['category'] ?? '');
    $date     = $_POST['date'] ?? '';
    
    if (!$id || $id < 1) {
        echo json_encode(['success' => false, 'message' => 'Invalid ID.']);
        exit;
    }
    if ($title === '' || $category === '') {
        echo json_encode(['success' => false, 'message' => 'Title and category are required.']);
        exit;
    }
    if (!is_numeric($amount) || (float)$amount <= 0) {
        echo json_encode(['success' => false, 'message' => 'Amount must be a positive number.']);
        exit;
    }
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        echo json_encode(['success' => false, 'message' => 'Invalid date format.']);
        exit;
    }
    
    $stmt = $pdo->prepare(
        'UPDATE expenses SET title = ?, amount = ?, category = ?, date_created = ? WHERE id = ?'
    );
    $stmt->execute([$title, round((float)$amount, 2), $category, $date, $id]);
    
    if ($stmt->rowCount() === 0) {
        // Check if record exists
        $check = $pdo->prepare('SELECT id FROM expenses WHERE id = ?');
        $check->execute([$id]);
        if (!$check->fetch()) {
            echo json_encode(['success' => false, 'message' => 'Record not found.']);
            exit;
        }
    }
    
    echo json_encode([
        'success' => true,
        'message' => 'Expense updated successfully.'
    ]);
    exit;
}

/* ── ADD ───────────────────────────────────────────────── */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $title    = trim($_POST['title'] ?? '');
    $amount   = $_POST['amount'] ?? '';
    $category = trim($_POST['category'] ?? '');
    $date     = $_POST['date'] ?? date('Y-m-d');
    
    if ($title === '' || $category === '') {
        echo json_encode(['success' => false, 'message' => 'Title and category are required.']);
        exit;
    }
    if (!is_numeric($amount) || (float)$amount <= 0) {
        echo json_encode(['success' => false, 'message' => 'Amount must be a positive number.']);
        exit;
    }
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        echo json_encode(['success' => false, 'message' => 'Invalid date format.']);
        exit;
    }
    
    $stmt = $pdo->prepare(
        'INSERT INTO expenses (title, amount, category, date_created) VALUES (?, ?, ?, ?)'
    );
    $stmt->execute([$title, round((float)$amount, 2), $category, $date]);
    echo json_encode([
        'success' => true,
        'message' => 'Expense added successfully.',
        'id'      => $pdo->lastInsertId()
    ]);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
