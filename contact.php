<?php
/* ============================================================
   Partner enquiry handler for aycit.org

   The form posts here; this mails the enquiry to the address in
   $TO and answers with JSON. site.js falls back to a mailto:
   compose window if this endpoint is unreachable, so the form
   still works if PHP or mail() is unavailable on the host.

   To change where enquiries land, edit $TO below.
   ============================================================ */

$TO      = 'contact@aycit.org';
$FROM    = 'contact@aycit.org';   /* must be on this domain or SPF/DKIM will fail */
$SUBJECT = 'AYC IT enquiry';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function fail($msg, $code = 400) {
    http_response_code($code);
    echo json_encode(array('ok' => false, 'error' => $msg));
    exit;
}

/* Preview lock: only signed-in visitors may use the form. */
require __DIR__ . '/_auth.php';
if (!preview_user()) {
    fail('Please sign in.', 401);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    fail('Method not allowed.', 405);
}

/* Honeypot. Bots fill every field they find; people never see this one. */
if (trim($_POST['website'] ?? '') !== '') {
    echo json_encode(array('ok' => true));   /* answer normally, drop silently */
    exit;
}

function field($name, $max = 2000) {
    $v = isset($_POST[$name]) ? (string) $_POST[$name] : '';
    $v = str_replace(array("\r\n", "\r"), "\n", trim($v));
    if (function_exists('mb_substr')) {
        return mb_substr($v, 0, $max, 'UTF-8');
    }
    return substr($v, 0, $max);
}

/* Strip anything that could open a second header block. */
function headerSafe($v) {
    return trim(preg_replace('/[\r\n\t]+/', ' ', $v));
}

$audience = field('audience', 20) === 'patient' ? 'patient' : 'pharmacy';
$name     = field('name', 120);
$email    = field('email', 200);
$city     = field('city', 120);
$pharmacy = field('pharmacy', 160);

if ($name === '' || $city === '') {
    fail('Please complete the required fields.');
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    fail('Please enter a valid email address.');
}
if ($audience === 'pharmacy' && $pharmacy === '') {
    fail('Please tell us the pharmacy name.');
}

$lines = array(
    'Audience:  ' . ($audience === 'patient' ? 'Patient' : 'Pharmacy'),
    'Name:      ' . $name,
    'Email:     ' . $email,
    'Phone:     ' . field('phone', 60),
    'City:      ' . $city,
);

if ($audience === 'pharmacy') {
    $lines[] = 'Pharmacy:  ' . $pharmacy;
    $lines[] = 'System:    ' . field('system', 60);
    $lines[] = 'Interest:  ' . field('interest', 80);
} else {
    $lines[] = 'Their pharmacy: ' . field('yourpharmacy', 160);
}

$lines[] = 'Reference: ' . field('ref', 40);
$lines[] = '';
$lines[] = 'MESSAGE';
$lines[] = field('message', 5000) !== '' ? field('message', 5000) : '(none)';
$lines[] = '';
$lines[] = '--';
$lines[] = 'Sent from ' . ($_SERVER['HTTP_HOST'] ?? 'the site') . ' at ' . gmdate('Y-m-d H:i:s') . ' UTC';

$body = implode("\n", $lines);

$subject = $SUBJECT . ' - ' . headerSafe($audience === 'patient' ? $name : $pharmacy);

$headers = implode("\r\n", array(
    'From: AYC IT Enquiries <' . $FROM . '>',
    'Reply-To: ' . headerSafe($name) . ' <' . headerSafe($email) . '>',
    'Content-Type: text/plain; charset=utf-8',
    'MIME-Version: 1.0',
    'X-Mailer: PHP/' . phpversion(),
));

$sent = @mail($TO, $subject, $body, $headers, '-f' . $FROM);

if (!$sent) {
    fail('Could not send right now.', 500);
}

echo json_encode(array('ok' => true));
