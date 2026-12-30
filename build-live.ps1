<# ============================================================
   Builds the live deploy of the aycit.org site.

     powershell -ExecutionPolicy Bypass -File build-live.ps1

   Writes ..\aycit-deploy-YYYYMMDD.zip. Upload it into the aycit.org
   document root (the folder that holds the live index.html) in
   cPanel File Manager and Extract, overwriting the files there.

   The deploy differs from the files in this folder in two ways:
     - every page loads style.css, site.js and analytics.js with a
       ?v= build stamp. The root .htaccess lets browsers keep CSS
       and JS for 7 days, so without the stamp a returning visitor
       gets the new page with last week's stylesheet and router.
     - every sitemap.xml entry gets today's date as its lastmod
   The pages are listed in $pages: a new page goes there and in
   sitemap.xml (404.html is the exception: noindex, not in the sitemap).
   serve.mjs and the two build scripts stay out.

   Entries are written with forward slashes. Compress-Archive in
   Windows PowerShell 5.1 writes backslashes, which cPanel's
   extractor turns into file names like "assets\favicon.png".
   ============================================================ #>
param([string]$Suffix = '')   # a second build on the same day: -Suffix b
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$src   = $PSScriptRoot
$now   = Get-Date
$zip   = Join-Path (Split-Path $src -Parent) ("aycit-deploy-" + $now.ToString('yyyyMMdd') + $Suffix + ".zip")
$ver   = $now.ToString('yyyyMMddHHmm')
$utf8  = New-Object System.Text.UTF8Encoding($false)

# ---- the pages, with cache-busting stamps -----------------------
$pages = 'index.html', 'services/index.html', 'industries/index.html', 'demos/index.html',
         'meridian/index.html', 'equinox/index.html', 'contact/index.html', 'privacy/index.html', '404.html'
$html = [ordered]@{}
foreach ($page in $pages) {
  $text = [IO.File]::ReadAllText((Join-Path $src $page), $utf8)
  foreach ($needle in 'href="/style.css"', 'src="/site.js"', 'src="/analytics.js"') {
    if (-not $text.Contains($needle)) { throw "$page no longer contains $needle - update build-live.ps1" }
    $text = $text.Replace($needle, $needle.TrimEnd('"') + "?v=$ver`"")
  }
  $text = $text.Replace('src="/meridian.js"', "src=`"/meridian.js?v=$ver`"")   # the Meridian page only
  $text = $text.Replace('src="/ads.js"', "src=`"/ads.js?v=$ver`"")   # the pages that can show an ad
  $html[$page] = $text
}

# ---- sitemap.xml, dated today -------------------------------------
$sitemap = [IO.File]::ReadAllText((Join-Path $src 'sitemap.xml'), $utf8)
if ($sitemap -notmatch '<lastmod>[^<]*</lastmod>') { throw 'sitemap.xml has no <lastmod> - update build-live.ps1' }
$sitemap = $sitemap -replace '<lastmod>[^<]*</lastmod>', ('<lastmod>' + $now.ToString('yyyy-MM-dd') + '</lastmod>')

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
  foreach ($page in $pages) { Add-Text $page $html[$page] }
  Add-Text 'sitemap.xml' $sitemap
  foreach ($f in '.htaccess', 'robots.txt', 'app-ads.txt', 'ads.txt', 'style.css', 'site.js', 'analytics.js', 'meridian.js', 'ads.js', 'contact.php') { Add-File $f (Join-Path $src $f) }
  Get-ChildItem (Join-Path $src 'assets') -File | ForEach-Object { Add-File ('assets/' + $_.Name) $_.FullName }
  Get-ChildItem (Join-Path $src 'assets\fonts') -File | ForEach-Object { Add-File ('assets/fonts/' + $_.Name) $_.FullName }
  # aycit.org/links: the bio-link page. noindex, not in the sitemap, not linked from the site.
  $links = [IO.File]::ReadAllText((Join-Path $src 'links\index.html'), $utf8)
  Add-Text 'links/index.html' $links.Replace('src="/ads.js"', "src=`"/ads.js?v=$ver`"")
  Add-File 'links/.htaccess' (Join-Path $src 'links\.htaccess')
  # aycit.org/equinox/...: the Equinox app's privacy policy, terms, cookies, health data notice, support
  # and account-deletion pages. Generated from equinox\legal\*.md by equinox\legal\build-legal.mjs.
  # Apple and Google link to these, so they must stay live. equinox/index.html is a normal page (above).
  Add-File 'equinox/mark.svg' (Join-Path $src 'equinox\mark.svg')
  foreach ($d in 'privacy', 'terms', 'cookies', 'health-data', 'support', 'delete-account') {
    Add-File ('equinox/' + $d + '/index.html') (Join-Path $src "equinox\$d\index.html")
  }
} finally {
  $archive.Dispose()
  $fs.Dispose()
}

Write-Host "Built $zip"
Write-Host 'Upload it into the aycit.org document root in cPanel File Manager, then Extract and overwrite.'
