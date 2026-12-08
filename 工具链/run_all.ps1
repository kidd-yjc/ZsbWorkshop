$env:ZSB_SITE = '升本工坊-v3.5.0'
Set-Location 'C:\Users\ASUS\Desktop\四川专升本'
$list = @('dom-smoke','v240-smoke','v310-smoke','v311-smoke','v3120-smoke','v320-smoke','v320-pro','v320-ai','v320-ics','v330-cap','v340-music','v341-lyric','v350-local','v360-smoke','v370-smoke','v380-smoke','v390-smoke','v3100-smoke','v3110-smoke')
$bad = @()
foreach ($s in $list) {
  $out = & node "_tools\$s.js" 2>&1
  $code = $LASTEXITCODE
  $tail = ($out | Select-Object -Last 4) -join ' | '
  if ($code -ne 0) { $bad += $s }
  Write-Output ("{0,-14} exit={1}  {2}" -f $s, $code, $tail)
}
Write-Output ('---')
if ($bad.Count -eq 0) { Write-Output '全部通过' } else { Write-Output ('失败: ' + ($bad -join ', ')) }