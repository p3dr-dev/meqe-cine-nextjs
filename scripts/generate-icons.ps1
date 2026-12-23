
Add-Type -AssemblyName System.Drawing

function New-MequeIcon {
  param([int]$Size, [string]$Path, [switch]$Maskable)
  $bmp = New-Object System.Drawing.Bitmap($Size, $Size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

  $bg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 8, 13, 10))
  $g.FillRectangle($bg, 0, 0, $Size, $Size)

  $glow = New-Object System.Drawing.Drawing2D.GraphicsPath
  $glow.AddEllipse(0, -($Size * 0.45), $Size, $Size)
  $glowBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush($glow)
  $glowBrush.CenterColor = [System.Drawing.Color]::FromArgb(120, 49, 92, 60)
  $glowBrush.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 8, 13, 10))
  $g.FillEllipse($glowBrush, 0, -($Size * 0.45), $Size, $Size)

  $margin = if ($Maskable) { $Size * 0.24 } else { $Size * 0.15 }
  $penWidth = [Math]::Max(2, $Size * 0.032)
  $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 217, 183, 91), $penWidth)
  $g.DrawEllipse($pen, $margin, $margin, $Size - 2 * $margin, $Size - 2 * $margin)

  $gold = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 243, 223, 155))
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center

  $scale = if ($Maskable) { 0.72 } else { 1.0 }
  $fontSmall = New-Object System.Drawing.Font('Georgia', [float]($Size * 0.105 * $scale), [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
  $fontBig = New-Object System.Drawing.Font('Georgia', [float]($Size * 0.135 * $scale), [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)

  $rect1 = New-Object System.Drawing.RectangleF(0, [float]($Size * 0.375), $Size, [float]($Size * 0.14))
  $rect2 = New-Object System.Drawing.RectangleF(0, [float]($Size * 0.495), $Size, [float]($Size * 0.16))
  $g.DrawString('MEQE', $fontSmall, $gold, $rect1, $sf)
  $g.DrawString('CINE', $fontBig, $gold, $rect2, $sf)

  $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose(); $pen.Dispose(); $gold.Dispose()
}

$root = Split-Path -Parent $PSScriptRoot
$iconsDir = Join-Path $root 'public\icons'
New-Item -ItemType Directory -Force -Path $iconsDir | Out-Null
New-MequeIcon -Size 192 -Path (Join-Path $iconsDir 'icon-192.png')
New-MequeIcon -Size 512 -Path (Join-Path $iconsDir 'icon-512.png')
New-MequeIcon -Size 512 -Path (Join-Path $iconsDir 'maskable-512.png') -Maskable
New-MequeIcon -Size 180 -Path (Join-Path $iconsDir 'apple-touch-icon.png')
New-MequeIcon -Size 64  -Path (Join-Path $root 'app\icon.png')
New-MequeIcon -Size 180 -Path (Join-Path $root 'app\apple-icon.png')
Get-ChildItem $iconsDir, (Join-Path $root 'app\icon.png'), (Join-Path $root 'app\apple-icon.png') | Select-Object Name, Length | Format-Table -AutoSize | Out-String
