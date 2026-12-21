<# ============================================================
   Builds the hidden preview of the aycit.org site.

     powershell -ExecutionPolicy Bypass -File build-preview.ps1

   Writes ..\aycit-preview-YYYYMMDD.zip. Extract it into a folder
   named "preview" inside the aycit.org document root (the folder
   that holds the live index.html). The live site is untouched and
   the preview answers at https://aycit.org/preview/.

   The preview differs from the files in this folder in three ways:
     - index.html gets a noindex robots tag and loses its canonical
       and og:url, which both point at the live root
     - a preview .htaccess stands in for the live one: a noindex
       header and no directory listings. It has no RewriteEngine
       line on purpose, so the root .htaccess HTTPS redirect still
       applies inside /preview/
     - serve.mjs, both build scripts, robots.txt and sitemap.xml stay out

   Entries are written with forward slashes. Compress-Archive in
   Windows PowerShell 5.1 writes backslashes, which cPanel's
   extractor turns into file names like "assets\favicon.png".
   ============================================================ #>
$ErrorActionPreference = 'Stop'

# The site is seven pages with root-absolute links (/style.css, /services/) since December 2026, so a
# copy under /preview/ would load the live stylesheet and link to the live pages.
throw 'build-preview.ps1 only knows the old one-page site. Preview locally instead: node serve.mjs'

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$src   = $PSScriptRoot
$stamp = Get-Date -Format 'yyyyMMdd'
$zip   = Join-Path (Split-Path $src -Parent) "aycit-preview-$stamp.zip"
$utf8  = New-Object System.Text.UTF8Encoding($false)

# ---- index.html, preview edition ------------------------------
$html = [IO.File]::ReadAllText((Join-Path $src 'index.html'), $utf8)
$viewport = '<meta name="viewport" content="width=device-width, initial-scale=1">'
foreach ($needle in '<link rel="canonical"', '<meta property="og:url"', $viewport) {
  if (-not $html.Contains($needle)) { throw "index.html no longer contains $needle - update build-preview.ps1" }
}
$html = $html -replace '(?m)^<link rel="canonical"[^\r\n]*\r?\n', ''
$html = $html -replace '(?m)^<meta property="og:url"[^\r\n]*\r?\n', ''
$html = $html.Replace($viewport, $viewport + "`n" + '<meta name="robots" content="noindex,nofollow">')

# ---- .htaccess for the preview folder --------------------------
$htaccess = @'
# aycit.org/preview - hidden preview build, kept out of search engines.
# The root .htaccess still applies here (HTTPS redirect, caching,
# security headers). Do not add RewriteEngine to this file: it would
# stop the root's HTTPS rule from applying inside this folder.

Options -Indexes
DirectoryIndex index.html

<IfModule mod_headers.c>
  Header set X-Robots-Tag "noindex, nofollow"
</IfModule>
'@

# ---- zip ---------------------------------------------------------
if (Test-Path $zip) { Remove-Item $zip }
$fs = [IO.File]::Open($zip, [IO.FileMode]::CreateNew)
$archive = New-Object System.IO.Compression.ZipArchive($fs, [System.IO.Compression.ZipArchiveMode]::Create)

function Add-Text($name, $text) {
  $w = New-Object IO.StreamWriter($archive.CreateEntry($name).Open(), $utf8)
  $w.Write($text.Replace("`r`n", "`n"))
  $w.Dispose()
}
function Add-File($name, $path) {
  [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $path, $name) | Out-Null
}

try {
  Add-Text 'index.html' $html
  Add-Text '.htaccess' $htaccess
  foreach ($f in 'style.css', 'site.js', 'analytics.js', 'contact.php') { Add-File $f (Join-Path $src $f) }
  Get-ChildItem (Join-Path $src 'assets') -File | ForEach-Object { Add-File ('assets/' + $_.Name) $_.FullName }
} finally {
  $archive.Dispose()
  $fs.Dispose()
}

Write-Host "Built $zip"
Write-Host 'Upload it into <aycit.org document root>/preview/ in cPanel File Manager, then Extract.'
