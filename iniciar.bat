@echo off
echo =======================================
echo Iniciando Servidor Local de Prueba...
echo =======================================
start cmd /k "node server.js"

echo Esperando 2 segundos...
timeout /t 2 /nobreak >nul

echo =======================================
echo Iniciando MAGI System Background...
echo =======================================
start cmd /c "npm start"
