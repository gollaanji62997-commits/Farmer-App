@echo off
setlocal
for %%F in (fix-page.ps1 fix-page.cmd) do (
  if exist "%%F" (
    echo removing %%F
    del "%%F"
  )
)
exit /b 0
