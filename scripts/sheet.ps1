# Puts test pictures side by side: powershell -File scripts/sheet.ps1 out 844 a b c   (names in screenshots/, no .png)
param([string]$o, [int]$h, [Parameter(ValueFromRemainingArguments)][string[]]$f)
Add-Type -AssemblyName System.Drawing; $d = Join-Path $PSScriptRoot '..\screenshots'
$I = $f | % { [System.Drawing.Image]::FromFile((Resolve-Path (Join-Path $d "$_.png"))) }; $w = 0; $I | % { $w += [int]($_.Width * $h / $_.Height) + 6 }
$b = New-Object System.Drawing.Bitmap $w, $h; $g = [System.Drawing.Graphics]::FromImage($b); $g.InterpolationMode = 'HighQualityBicubic'; $x = 0
$I | % { $q = [int]($_.Width * $h / $_.Height); $g.DrawImage($_, $x, 0, $q, $h); $x += $q + 6; $_.Dispose() }; $g.Dispose(); $b.Save((Join-Path $d "$o.png")); $b.Dispose()
