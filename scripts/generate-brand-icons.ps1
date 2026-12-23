
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$logoPath = Join-Path $root 'public\brand\logo-meqe.png'
$iconsDir = Join-Path $root 'public\icons'
New-Item -ItemType Directory -Force -Path $iconsDir | Out-Null

function New-BrandIcon {
  param([int]$Size, [string]$Path, [switch]$Maskable)
  $logo = [System.Drawing.Image]::FromFile($logoPath)
  try {
    $bmp = New-Object System.Drawing.Bitmap($Size, $Size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    try {
      $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.Clear([System.Drawing.Color]::White)
      $margin = if ($Maskable) { $Size * 0.22 } else { $Size * 0.05 }
      $target = $Size - 2 * $margin
      $scale = [Math]::Min($target / $logo.Width, $target / $logo.Height)
      $w = $logo.Width * $scale
      $h = $logo.Height * $scale
      $g.DrawImage($logo, [float](($Size - $w) / 2), [float](($Size - $h) / 2), [float]$w, [float]$h)
    } finally { $g.Dispose() }
    $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
  } finally { $logo.Dispose() }
}

New-BrandIcon -Size 192 -Path (Join-Path $iconsDir 'icon-192.png')
New-BrandIcon -Size 512 -Path (Join-Path $iconsDir 'icon-512.png')
New-BrandIcon -Size 512 -Path (Join-Path $iconsDir 'maskable-512.png') -Maskable
New-BrandIcon -Size 180 -Path (Join-Path $iconsDir 'apple-touch-icon.png')
New-BrandIcon -Size 64  -Path (Join-Path $root 'app\icon.png')
New-BrandIcon -Size 180 -Path (Join-Path $root 'app\apple-icon.png')
Get-ChildItem $iconsDir, (Join-Path $root 'app\icon.png'), (Join-Path $root 'app\apple-icon.png') | Select-Object Name, Length | Format-Table -AutoSize | Out-String
