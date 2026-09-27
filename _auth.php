<?php
/* ============================================================
   Shared session helpers for the preview lock.
   Used by gate.php (pages and files) and contact.php (form).
   Blocked from the web by .htaccess.
   ============================================================ */

require __DIR__ . '/_auth-users.php';

function preview_session_start() {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $life = PREVIEW_SESSION_DAYS * 86400;
    ini_set('session.gc_maxlifetime', (string)$life);
    ini_set('session.use_strict_mode', '1');
    session_name('aycit_preview');
    session_set_cookie_params(array(
        'lifetime' => $life,
        'path'     => '/',
        'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,
        'samesite' => 'Lax',
    ));
    session_start();
}

function preview_user() {
    if (!PREVIEW_LOCK) return 'public';
    preview_session_start();
    global $PREVIEW_USERS;
    $u = $_SESSION['preview_user'] ?? null;
    $t = $_SESSION['preview_at'] ?? 0;
    /* A revoked group is signed out on its next request. */
    if (!$u || !isset($PREVIEW_USERS[$u])) return null;
    if (time() - $t > PREVIEW_SESSION_DAYS * 86400) return null;
    return $u;
}

/* ---- Brute-force brake: 8 failures per IP in 15 minutes ---- */
function preview_throttle_file() {
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    return sys_get_temp_dir() . '/aycit_gate_' . hash('sha256', $ip);
}
function preview_failures() {
    $f = preview_throttle_file();
    if (!is_file($f)) return array();
    $list = json_decode((string)@file_get_contents($f), true);
    if (!is_array($list)) return array();
    $cut = time() - 900;
    return array_values(array_filter($list, function ($t) use ($cut) { return $t > $cut; }));
}
function preview_is_throttled() { return count(preview_failures()) >= 8; }
function preview_record_failure() {
    $list = preview_failures();
    $list[] = time();
    @file_put_contents(preview_throttle_file(), json_encode($list), LOCK_EX);
}
function preview_clear_failures() { @unlink(preview_throttle_file()); }
