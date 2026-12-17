$path = Join-Path $PWD 'src\app\farmer\products\page.tsx'
Get-Content $path | Select-Object -Last 40
