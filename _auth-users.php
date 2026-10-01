<?php
/* ============================================================
   PREVIEW ACCESS — who can sign in
   While the site is in development, every page sits behind the
   sign-in screen in gate.php. Each group gets its own login, so
   one group's access can be revoked without touching the others.

   Passwords are stored as bcrypt hashes, never in plain text.

   To REVOKE a group: delete its line and upload this file.
   To ADD or CHANGE a password: generate a hash in cPanel >
   Terminal with
       php -r "echo password_hash('the-new-password', PASSWORD_DEFAULT);"
   and paste it in as the value.

   To TAKE THE LOCK OFF at launch: set PREVIEW_LOCK to false.
   This file is blocked from the web by .htaccess.
   ============================================================ */

const PREVIEW_LOCK = true;

$PREVIEW_USERS = array(
    'investors'  => '$2y$12$REDACTED',
    'cofounders' => '$2y$12$REDACTED',
    'legal'      => '$2y$12$REDACTED',
    'intern'     => '$2y$12$REDACTED',
);

/* How long a sign-in lasts before asking again. */
const PREVIEW_SESSION_DAYS = 7;
