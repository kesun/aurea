@echo off
title Veloura
set "VELOURA_HOME=%~dp0"
powershell.exe -NoProfile -Command "$file=Join-Path $env:VELOURA_HOME 'serve.cjs'; Get-CimInstance Win32_Process -Filter 'Name=''node.exe''' | Where-Object { $_.CommandLine.Trim().EndsWith(([char]34 + $file + [char]34)) } | ForEach-Object { Stop-Process -Id $_.ProcessId }"
