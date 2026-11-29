@echo off
title Pets Care Management System
echo =====================================================
echo   Pets Care Management System
echo =====================================================
echo.
set "JAVA_HOME=C:\Program Files\Java\jdk-25"
set "MVN=C:\Users\win-10\apache-maven-3.9.6\bin\mvn.cmd"
set "MAVEN_OPTS=-Xshare:off -Xms64m -Xmx256m -XX:MaxMetaspaceSize=128m -XX:+UseSerialGC"
echo   URL  : http://localhost:8085
echo   Admin: username=admin  password=admin123
echo.
echo Starting... (do not close this window)
echo.
"%MVN%" spring-boot:run -Dspring-boot.run.jvmArguments="-Xshare:off -Xms64m -Xmx200m -XX:MaxMetaspaceSize=128m -XX:+UseSerialGC"
pause
