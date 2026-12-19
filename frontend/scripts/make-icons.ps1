Add-Type -AssemblyName System.Drawing

function New-Icon([int]$size, [string]$out) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

  $green = [System.Drawing.ColorTranslator]::FromHtml('#123D2A')
  $gold = [System.Drawing.ColorTranslator]::FromHtml('#F3C969')
  $g.Clear($green)

  $brush = New-Object System.Drawing.SolidBrush($gold)
  $cx = $size / 2
  $cy = $size / 2
  $r = $size * 0.26
  $g.FillEllipse($brush, $cx - $r, $cy - $r, 2 * $r, 2 * $r)

  $stemPen = New-Object System.Drawing.Pen($green, [Math]::Max(4, $size * 0.05))
  $stemPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $stemPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $g.DrawLine($stemPen, $cx, $cy + $r * 0.6, $cx, $cy + $r * 1.7)
  $leafBrush = New-Object System.Drawing.SolidBrush($green)
  $g.FillEllipse($leafBrush, $cx - $r * 0.95, $cy - $r * 0.25, $r * 0.85, $r * 0.5)
  $g.FillEllipse($leafBrush, $cx + $r * 0.1, $cy - $r * 0.55, $r * 0.85, $r * 0.5)

  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
}

New-Icon 192 'public/icon-192.png'
New-Icon 512 'public/icon-512.png'
