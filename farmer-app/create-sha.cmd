@echo off
setlocal
echo === file hashes ===
for %%F in (package.json package-lock.json tsconfig.json) do (
  if exist "%%F" (
    certutil -hashfile "%%F" SHA256 >nul 2>&1
    certutil -hashfile "%%F" SHA256 | findstr /v /c:"SHA256 hash of" /c:"CertUtil" /c:"%" /c:"" | findstr /v "^$" | findstr /v " "
  )
)
exit /b 0
