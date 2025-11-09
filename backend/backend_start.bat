@echo off
REM Ez a szkript megtisztítja, lefordítja és elindítja a Spring Boot alkalmazást.

echo.
echo === SmartCodeGen Backend Inditasa ===
echo.

REM Navigalas a pom.xml mappajaba (ahol a script van)
REM Ez biztosítja, hogy a Maven a helyes mappaban fusson
cd /d "%~dp0"

echo Tisztitas es buildeles (mvn clean install)...
call mvn clean install

REM Ellenorizze, hogy a build sikeres volt-e
if %errorlevel% neq 0 (
    echo.
    echo Hiba tortent a buildeles soran! Kerlek ellenorizd a logokat.
    pause
    exit /b %errorlevel%
)

echo.
echo Build sikeres! Inditom a JAR fajlt...
echo.

REM Navigalas a target mappaba
cd target

REM JAR fajl inditasa
java -jar backend-1.0.0.jar

REM Esetleg varakozas (ha szeretned, hogy a konzol ne zarodjon be azonnal a JAR leallasa utan)
REM pause