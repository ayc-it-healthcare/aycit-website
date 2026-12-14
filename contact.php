<?php
/* ============================================================
   Enquiry handler for aycit.org (providers and patients)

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

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    fail('Method not allowed.', 405);
}

/* Honeypot. Bots fill every field they find; people never see this one. */
if (trim($_POST['website'] ?? '') !== '') {
    echo json_encode(array('ok' => true));   /* answer normally, drop silently */
    exit;
}

function field($name, $max = 2000) {
    $v = isset($_POST[$name]) && !is_array($_POST[$name]) ? (string) $_POST[$name] : '';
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

/* Checkbox groups arrive as an array (name="interest[]"). */
function listField($name, $maxItems = 10, $max = 60) {
    $v = isset($_POST[$name]) && is_array($_POST[$name]) ? $_POST[$name] : array();
    $out = array();
    foreach (array_slice($v, 0, $maxItems) as $item) {
        $item = headerSafe((string) $item);
        if ($item === '') continue;
        $out[] = function_exists('mb_substr') ? mb_substr($item, 0, $max, 'UTF-8') : substr($item, 0, $max);
    }
    return $out ? implode(', ', $out) : '(none ticked)';
}

/* "provider" is any healthcare organization. Patients must stay labelled
   "Patient": the Discord bot matches "Audience:  Patient" to post those
   enquiries without the sender's details. */
$audience = field('audience', 20) === 'patient' ? 'patient' : 'provider';
$name     = field('name', 120);
$email    = field('email', 200);
$city     = field('city', 120);
$org      = field('organization', 160);
$message  = field('message', 5000);

/* The bio-link page (aycit.org/links) sends a short message: name, email
   and message, with no city or organization. */
$short = field('form', 20) === 'links';

if ($name === '' || ($short ? $message === '' : $city === '')) {
    fail('Please complete the required fields.');
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    fail('Please enter a valid email address.');
}
if (!$short && $audience === 'provider' && $org === '') {
    fail("Please tell us the organization's name.");
}

$lines = array(
    'Audience:  ' . ($audience === 'patient' ? 'Patient' : 'Provider'),
    'Name:      ' . $name,
    'Email:     ' . $email,
);

if ($short) {
    $lines[] = 'Source:    aycit.org/links (bio-link message)';
} else {
    $lines[] = 'Phone:     ' . field('phone', 60);
    $lines[] = 'City:      ' . $city;
    if ($audience === 'provider') {
        $lines[] = 'Organization: ' . $org;
        $lines[] = 'Type:      ' . field('orgtype', 60);
        $lines[] = 'Systems:   ' . field('system', 200);
        $lines[] = 'Interests: ' . listField('interest');
    } else {
        $lines[] = 'Their provider: ' . field('yourprovider', 160);
    }
    $lines[] = 'Reference: ' . field('ref', 40);
}

$lines[] = '';
$lines[] = 'MESSAGE';
$lines[] = $message !== '' ? $message : '(none)';
$lines[] = '';
$lines[] = '--';
/* The path shows whether this came from the live site or /preview/. */
$lines[] = 'Sent from ' . ($_SERVER['HTTP_HOST'] ?? 'the site') . ($_SERVER['SCRIPT_NAME'] ?? '') . ' at ' . gmdate('Y-m-d H:i:s') . ' UTC';

$body = implode("\n", $lines);

$subject = $SUBJECT . ' - ' . headerSafe($audience === 'patient' || $org === '' ? $name : $org);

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
