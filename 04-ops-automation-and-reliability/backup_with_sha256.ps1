<#
.SYNOPSIS
  Automated, verified backup script with tar integrity check, SHA256 checksum, and safe retention pruning.
.DESCRIPTION
  Creates a timestamped .tar.gz archive from SourceDir, verifies archive readability via `tar -tzf`,
  computes a SHA256 checksum file, and prunes older archives ONLY after the new backup passes verification.
#>
param(
  [Parameter(Mandatory = $true)]
  [string]$SourceDir,

  [Parameter(Mandatory = $true)]
  [string]$DestinationDir,

  [int]$KeepLatest = 2
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $SourceDir)) {
  throw "Source directory does not exist: $SourceDir"
}

New-Item -ItemType Directory -Force -Path $DestinationDir | Out-Null

$timestamp   = (Get-Date).ToString("yyyy-MM-dd_HHmmss")
$archiveName = "backup_$timestamp.tar.gz"
$archivePath = Join-Path $DestinationDir $archiveName
$shaPath     = "$archivePath.sha256"

Write-Host "[1/4] Creating archive: $archivePath"
& tar -czf $archivePath -C (Split-Path $SourceDir -Parent) (Split-Path $SourceDir -Leaf)
if ($LASTEXITCODE -ne 0) {
  throw "tar creation failed with exit code $LASTEXITCODE"
}

Write-Host "[2/4] Verifying archive integrity (tar -tzf)..."
$null = & tar -tzf $archivePath
if ($LASTEXITCODE -ne 0) {
  Remove-Item -Force $archivePath -ErrorAction SilentlyContinue
  throw "Archive verification failed - removed corrupted archive."
}

Write-Host "[3/4] Generating SHA256 checksum..."
$hash = (Get-FileHash -Path $archivePath -Algorithm SHA256).Hash
"$hash  $archiveName" | Set-Content -Path $shaPath -Encoding UTF8

Write-Host "[4/4] Applying retention policy (keep latest $KeepLatest verified backups)..."
$existing = Get-ChildItem -Path $DestinationDir -Filter "backup_*.tar.gz" |
  Sort-Object LastWriteTime -Descending

if ($existing.Count -gt $KeepLatest) {
  $toRemove = $existing | Select-Object -Skip $KeepLatest
  foreach ($old in $toRemove) {
    Remove-Item -Force $old.FullName -ErrorAction SilentlyContinue
    Remove-Item -Force "$($old.FullName).sha256" -ErrorAction SilentlyContinue
    Write-Host "  Pruned old backup: $($old.Name)"
  }
}

Write-Host "Backup completed and verified: $archiveName (SHA256: $hash)"
