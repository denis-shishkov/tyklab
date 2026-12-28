param([Parameter(Mandatory)][string]$SigningDirectory,[string]$Gradle="$PSScriptRoot\gradlew.bat",[switch]$Initialize,[switch]$IncludePilot)
$ErrorActionPreference='Stop'
$root=[System.IO.Path]::GetFullPath($SigningDirectory)
$secret=Join-Path $root 'password.dpapi'
$store=Join-Path $root 'tyklab.p12'
if ($Initialize) {
    if ((Test-Path $store) -or (Test-Path $secret)) { throw 'Signing files already exist' }
    New-Item -ItemType Directory -Force $root | Out-Null
    $bytes=[byte[]]::new(32)
    [System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
    [Convert]::ToBase64String($bytes) | ConvertTo-SecureString -AsPlainText -Force | ConvertFrom-SecureString | Set-Content $secret
}
$pass=Get-Content $secret | ConvertTo-SecureString
Push-Location $PSScriptRoot
try {
    $env:TYK_PASSWORD=[System.Net.NetworkCredential]::new('',$pass).Password
    $env:TYK_STORE=$store
    if ($Initialize) {
        & "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -storetype PKCS12 -keystore $store -storepass:env TYK_PASSWORD -keypass:env TYK_PASSWORD -alias tyklab -keyalg RSA -keysize 3072 -validity 12000 -dname 'CN=TykLab Android, O=TykLab'
        if ($LASTEXITCODE) {throw 'Key generation failed'}
    }
    if (!(Test-Path $store)) { throw 'Missing keystore' }
    $tasks=@('assembleRelease','bundleRelease')
    if ($IncludePilot) { $tasks+='assemblePilot' }
    & $Gradle --no-daemon --console=plain @tasks
    if ($LASTEXITCODE) {throw 'Android build failed'}
} finally {
    Remove-Item Env:TYK_PASSWORD,Env:TYK_STORE -ErrorAction SilentlyContinue
    Pop-Location
}
