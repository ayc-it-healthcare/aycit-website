<?php
/* ============================================================
   PREVIEW LOCK — every page and file passes through here.

   .htaccess routes all requests to this script. If the visitor
   is signed in, it serves the file they asked for; if not, it
   shows the sign-in screen. Because the files are only ever
   handed out by this script, the site cannot be read by
   viewing source, guessing a URL or turning off JavaScript.

   Logins live in _auth-users.php. Sign out: /gate.php?logout=1
   ============================================================ */

require __DIR__ . '/_auth.php';

header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');

/* ---- What was asked for ----------------------------------- */
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = rawurldecode($path);
if ($path === '/gate.php') $path = '/';

/* ---- Sign out --------------------------------------------- */
if (isset($_GET['logout'])) {
    preview_session_start();
    $_SESSION = array();
    session_destroy();
    setcookie('aycit_preview', '', time() - 3600, '/');
    header('Location: /', true, 303);
    exit;
}

/* ---- Sign in ---------------------------------------------- */
$error = '';
if (PREVIEW_LOCK && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && isset($_POST['gate_user'])) {
    preview_session_start();
    $user = strtolower(trim((string)($_POST['gate_user'] ?? '')));
    $pass = (string)($_POST['gate_pass'] ?? '');
    $csrf = (string)($_POST['gate_csrf'] ?? '');

    if (preview_is_throttled()) {
        $error = 'Too many attempts. Try again in 15 minutes.';
    } elseif (!hash_equals($_SESSION['gate_csrf'] ?? '', $csrf)) {
        $error = 'Your session expired. Please try again.';
    } else {
        global $PREVIEW_USERS;
        /* Verify against a dummy hash for unknown names so timing does not reveal which names exist. */
        $hash = $PREVIEW_USERS[$user] ?? '$2y$12$REDACTED';
        if (password_verify($pass, $hash) && isset($PREVIEW_USERS[$user])) {
            session_regenerate_id(true);
            $_SESSION['preview_user'] = $user;
            $_SESSION['preview_at']   = time();
            unset($_SESSION['gate_csrf']);
            preview_clear_failures();
            header('Location: ' . ($path === '' ? '/' : $path), true, 303);
            exit;
        }
        preview_record_failure();
        usleep(600000);
        $error = 'That username and password do not match.';
    }
}

/* ---- Not signed in: show the lock screen ------------------ */
if (!preview_user()) {
    preview_session_start();
    if (empty($_SESSION['gate_csrf'])) $_SESSION['gate_csrf'] = bin2hex(random_bytes(16));
    http_response_code(401);
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');
    $action = htmlspecialchars($path, ENT_QUOTES);
    $csrf   = htmlspecialchars($_SESSION['gate_csrf'], ENT_QUOTES);
    $err    = htmlspecialchars($error, ENT_QUOTES);
    $lastU  = htmlspecialchars((string)($_POST['gate_user'] ?? ''), ENT_QUOTES);
    ?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>AYC IT Healthcare — Private preview</title>
<link rel="icon" type="image/png" href="/assets/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:wght@400;500;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet">
<style>
  :root{--paper:#FBFAF7;--paper-2:#F4F2EC;--card:#FFFFFF;--ink:#16211F;--slate:#6A7573;--slate-2:#98A19E;
        --rule:#E8E4DB;--rule-2:#D5D0C4;--teal:#2D5D55;--teal-d:#1E413B;--teal-l:#E7F0ED;--err:#B4493A;--err-bg:#FBEDEA}
  *{box-sizing:border-box}
  html,body{margin:0;min-height:100%}
  body{background:var(--paper);color:var(--ink);font:16px/1.55 "DM Sans",system-ui,sans-serif;
       min-height:100vh;display:flex;align-items:center;justify-content:center;padding:32px 16px}
  .gate{width:100%;max-width:400px}
  .mark{display:flex;align-items:center;gap:12px;margin-bottom:28px}
  .chip{width:40px;height:40px;border-radius:10px;background:var(--teal);display:grid;place-items:center}
  .mark b{display:block;font-weight:700;font-size:17px;letter-spacing:.01em;line-height:1.1}
  .mark small{display:block;font:500 10px/1.4 "DM Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--slate)}
  .card{background:var(--card);border:1px solid var(--rule);border-radius:14px;padding:28px 24px;box-shadow:0 1px 2px rgba(22,33,31,.04),0 8px 28px rgba(22,33,31,.06)}
  .tag{display:inline-block;font:500 10.5px/1 "DM Mono",monospace;letter-spacing:.14em;text-transform:uppercase;
       color:var(--teal);background:var(--teal-l);border-radius:999px;padding:7px 11px;margin-bottom:16px}
  h1{font:700 26px/1.2 "Playfair Display",Georgia,serif;margin:0 0 8px}
  p.sub{margin:0 0 22px;color:var(--slate);font-size:14.5px}
  label{display:block;font:500 11px/1 "DM Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--slate);margin:0 0 7px}
  input{width:100%;font:inherit;color:var(--ink);background:var(--paper);border:1px solid var(--rule-2);border-radius:9px;padding:11px 13px;margin-bottom:16px}
  input:focus{outline:none;border-color:var(--teal);box-shadow:0 0 0 3px var(--teal-l);background:#fff}
  button{width:100%;font:700 15px/1 "DM Sans",sans-serif;color:#fff;background:var(--teal);border:0;border-radius:9px;padding:14px;cursor:pointer;margin-top:4px}
  button:hover{background:var(--teal-d)}
  .err{background:var(--err-bg);color:var(--err);border-radius:9px;padding:10px 12px;font-size:14px;margin:0 0 16px}
  .foot{margin-top:18px;text-align:center;font:400 11px/1.6 "DM Mono",monospace;letter-spacing:.06em;color:var(--slate-2)}
</style>
</head>
<body>
  <main class="gate">
    <div class="mark">
      <span class="chip"><img src="/assets/ayc-mark.png" alt="" width="24" height="24"></span>
      <span><b>AYC IT</b><small>Healthcare</small></span>
    </div>
    <div class="card">
      <span class="tag">Development preview</span>
      <h1>Private preview</h1>
      <p class="sub">This site is in development and shared by invitation only. Sign in with the credentials you were given.</p>
      <?php if ($err): ?><p class="err" role="alert"><?= $err ?></p><?php endif; ?>
      <form method="post" action="<?= $action ?>" autocomplete="on">
        <input type="hidden" name="gate_csrf" value="<?= $csrf ?>">
        <label for="u">Username</label>
        <input id="u" name="gate_user" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required value="<?= $lastU ?>" <?= $lastU ? '' : 'autofocus' ?>>
        <label for="p">Password</label>
        <input id="p" name="gate_pass" type="password" autocomplete="current-password" required <?= $lastU ? 'autofocus' : '' ?>>
        <button type="submit">Sign in</button>
      </form>
    </div>
    <p class="foot">Confidential · Please do not share your login</p>
  </main>
</body>
</html>
<?php
    exit;
}

/* ---- Signed in: serve the requested file ------------------ */
$TYPES = array(
    'html' => 'text/html; charset=utf-8',
    'css'  => 'text/css; charset=utf-8',
    'js'   => 'application/javascript; charset=utf-8',
    'json' => 'application/json; charset=utf-8',
    'xml'  => 'application/xml; charset=utf-8',
    'txt'  => 'text/plain; charset=utf-8',
    'png'  => 'image/png',
    'jpg'  => 'image/jpeg',
    'jpeg' => 'image/jpeg',
    'gif'  => 'image/gif',
    'webp' => 'image/webp',
    'svg'  => 'image/svg+xml',
    'ico'  => 'image/x-icon',
    'woff2'=> 'font/woff2',
    'pdf'  => 'application/pdf',
);

$rel = ltrim($path, '/');
if ($rel === '' || substr($rel, -1) === '/') $rel .= 'index.html';

$root = realpath(__DIR__);
$file = realpath($root . '/' . $rel);
$ext  = strtolower(pathinfo($rel, PATHINFO_EXTENSION));

$hidden = preg_match('#(^|/)[._]#', $rel);   /* dotfiles and _private files */
if (!$file || strpos($file, $root . DIRECTORY_SEPARATOR) !== 0 || !is_file($file) || $hidden || !isset($TYPES[$ext])) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Not found.';
    exit;
}

header('Content-Type: ' . $TYPES[$ext]);
header('Content-Length: ' . filesize($file));
/* Private: browsers may cache, shared proxies may not. HTML is never cached so edits show at once. */
header('Cache-Control: ' . ($ext === 'html' ? 'private, no-cache, must-revalidate' : 'private, max-age=604800'));
header('Last-Modified: ' . gmdate('D, d M Y H:i:s', filemtime($file)) . ' GMT');
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'HEAD') readfile($file);
