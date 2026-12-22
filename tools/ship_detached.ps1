param([int]$Through = 9)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path $PSScriptRoot)
$tag = 'v' + (Get-Content VERSION -Raw).Trim().Replace('.','_')
$out = Join-Path $PWD "_out\ship-$tag"
New-Item -Type Directory -Path $out -Force | Out-Null
$python = (Get-Item 'D:\toolchains\uv-python\cpython-3.11.15-windows-x86_64-none\python.exe').FullName
$env:Path = "$(Split-Path $python);C:\Program Files\Git\bin;$env:Path"
$env:ELECTRON_CACHE = "$env:LOCALAPPDATA\electron\Cache"
$env:ELECTRON_BUILDER_CACHE = "$PWD\_out\builder-cache"
$env:LOCALAPPDATA = "$PWD\_out\local"
$env:TEMP = $env:LOCALAPPDATA
$env:TMP = $env:TEMP
$env:PYTHONUTF8='1'
$env:npm_config_logs_dir="$PWD\_out\npm"
$log = "$out\job-$Through"
$proc=Start-Process -FilePath $python -ArgumentList "-u ..\tools\gentle.py run --preset ship --release --deadline 750 -- python -u tools/ship.py $Through" -WindowStyle Hidden -RedirectStandardOutput "$log.log" -RedirectStandardError "$log.err" -PassThru
$proc.Id | Set-Content "$log.pid"
Write-Output "SHIP PID $($proc.Id) LOG $log.log"
