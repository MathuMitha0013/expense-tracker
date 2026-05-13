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

function generateToken(): string {
    return bin2hex(random_bytes(32));
}

function getTokenExpiry(int $days = 7): string {
    return date('Y-m-d H:i:s', strtotime("+{$days} days"));
}

/* ── REGISTER ───────────────────────────────────────────── */
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'register') {
    $username = trim($_POST['username'] ?? '');
    $email    = trim($_POST['email'] ?? '');
    $password = $_POST['password'] ?? '';
    
    if ($username === '' || $email === '' || $password === '') {
        echo json_encode(['success' => false, 'message' => 'All fields are required.']);
        exit;
    }
    
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        echo json_encode(['success' => false, 'message' => 'Invalid email format.']);
        exit;
    }
    
    if (strlen($username) < 3 || strlen($username) > 50) {
        echo json_encode(['success' => false, 'message' => 'Username must be 3-50 characters.']);
        exit;
    }
    
    if (strlen($password) < 6) {
        echo json_encode(['success' => false, 'message' => 'Password must be at least 6 characters.']);
        exit;
    }
    
    // Check if username or email exists
    $check = $pdo->prepare('SELECT id FROM users WHERE username = ? OR email = ?');
    $check->execute([$username, $email]);
    if ($check->fetch()) {
        echo json_encode(['success' => false, 'message' => 'Username or email already exists.']);
        exit;
    }
    
    $passwordHash = password_hash($password, PASSWORD_DEFAULT);
    
    $stmt = $pdo->prepare('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)');
    $stmt->execute([$username, $email, $passwordHash]);
    
    echo json_encode([
        'success' => true,
        'message' => 'Registration successful! Please login.'
    ]);
    exit;
}

/* ── LOGIN ─────────────────────────────────────────────── */
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'login') {
    $username = trim($_POST['username'] ?? '');
    $password = $_POST['password'] ?? '';
    
    if ($username === '' || $password === '') {
        echo json_encode(['success' => false, 'message' => 'Username and password are required.']);
        exit;
    }
    
    $stmt = $pdo->prepare('SELECT * FROM users WHERE username = ? OR email = ?');
    $stmt->execute([$username, $username]);
    $user = $stmt->fetch();
    
    if (!$user || !password_verify($password, $user['password_hash'])) {
        echo json_encode(['success' => false, 'message' => 'Invalid username or password.']);
        exit;
    }
    
    // Generate session token
    $token = generateToken();
    $expires = getTokenExpiry(7);
    
    $stmt = $pdo->prepare('INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, ?)');
    $stmt->execute([$user['id'], $token, $expires]);
    
    // Set cookie for 7 days
    setcookie('auth_token', $token, time() + (7 * 24 * 60 * 60), '/', '', false, true);
    
    echo json_encode([
        'success' => true,
        'message' => 'Login successful!',
        'user' => [
            'id' => $user['id'],
            'username' => $user['username'],
            'email' => $user['email']
        ]
    ]);
    exit;
}

/* ── LOGOUT ────────────────────────────────────────────── */
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'logout') {
    $token = $_COOKIE['auth_token'] ?? '';
    
    if ($token) {
        $stmt = $pdo->prepare('DELETE FROM sessions WHERE token = ?');
        $stmt->execute([$token]);
        
        // Clear cookie
        setcookie('auth_token', '', time() - 3600, '/', '', false, true);
    }
    
    echo json_encode(['success' => true, 'message' => 'Logged out successfully.']);
    exit;
}

/* ── VERIFY SESSION ────────────────────────────────────── */
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'verify') {
    $token = $_COOKIE['auth_token'] ?? '';
    
    if (!$token) {
        echo json_encode(['success' => false, 'authenticated' => false]);
        exit;
    }
    
    $stmt = $pdo->prepare('
        SELECT s.*, u.id, u.username, u.email 
        FROM sessions s 
        JOIN users u ON s.user_id = u.id 
        WHERE s.token = ? AND s.expires_at > NOW()
    ');
    $stmt->execute([$token]);
    $session = $stmt->fetch();
    
    if (!$session) {
        echo json_encode(['success' => false, 'authenticated' => false]);
        exit;
    }
    
    echo json_encode([
        'success' => true,
        'authenticated' => true,
        'user' => [
            'id' => $session['id'],
            'username' => $session['username'],
            'email' => $session['email']
        ]
    ]);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method not allowed.']);