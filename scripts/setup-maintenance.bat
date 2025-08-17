@echo off
echo ========================================
echo   Configuracao de Manutencao do Cache
echo ========================================
echo.

echo Instalando dependencias...
npm install sharp

echo.
echo Criando diretorios temporarios...
if not exist "public\uploads\temp" mkdir "public\uploads\temp"
if not exist "api-bridge\uploads\temp" mkdir "api-bridge\uploads\temp"

echo.
echo Configurando limpeza automatica...
echo @echo off > "clean-cache.bat"
echo echo Limpando cache automaticamente... >> "clean-cache.bat"
echo node scripts\clean-cache.js >> "clean-cache.bat"
echo pause >> "clean-cache.bat"

echo.
echo ========================================
echo   Configuracao Concluida!
echo ========================================
echo.
echo Comandos disponiveis:
echo   npm run clean-cache    - Limpar cache manualmente
echo   npm run optimize-images - Otimizar imagens
echo   npm run maintenance    - Limpar cache + otimizar imagens
echo   clean-cache.bat        - Limpar cache (duplo clique)
echo.
echo Para limpeza automatica, adicione ao Agendador de Tarefas:
echo   clean-cache.bat
echo.
pause 