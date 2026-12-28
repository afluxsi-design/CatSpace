@echo off
setlocal
pushd "%~dp0\..\.."
where node >nul 2>nul
if errorlevel 1 goto :missing
node -e "const [a,b]=process.versions.node.split('.').map(Number);if(a<22||(a===22&&b<13))process.exit(1)"
if errorlevel 1 goto :missing
node --experimental-sqlite --test
if errorlevel 1 goto :failed
echo.
echo LOCAL TESTS PASSED. This is not production authorization.
popd
pause
exit /b 0
:missing
echo Node.js 22.13 or newer is required. Nothing was installed or published.
goto :failed
:failed
echo VALIDATION FAILED. Do not publish this archive.
popd
pause
exit /b 1
