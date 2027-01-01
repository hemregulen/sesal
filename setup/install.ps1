[CmdletBinding()]
param([switch]$Regular, [switch]$NoLaunch)
$ErrorActionPreference = 'Stop'
if (-not [Environment]::Is64BitOperatingSystem) { throw '64 bit Windows gerekli.' }
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Add-Type -AssemblyName System.IO.Compression.FileSystem
$src = Split-Path -Parent $PSScriptRoot
$base = Join-Path $env:LOCALAPPDATA 'SesAl'
$tools = Join-Path $base 'tools'
$ext = Join-Path $base 'extension'
$tmp = Join-Path ([IO.Path]::GetTempPath()) ('sesal-' + [guid]::NewGuid())
$utf8 = New-Object System.Text.UTF8Encoding($false)
$id = 'mcleddebpabenkjckhpcdmmofailbacc'
$name = 'com.hemregulen.sesal'
$browser = Join-Path $base 'chrome-win64\chrome.exe'
$chromeVersion = '159.0.8154.112'
$ffVersion = '9.1'
$client = New-Object System.Net.WebClient
$client.Headers['User-Agent'] = 'SesAl-Setup/1.0'

function Get-VerifiedFile($Url, $Hash, $Target) {
    if ((Test-Path -LiteralPath $Target) -and ((Get-FileHash -LiteralPath $Target -Algorithm SHA256).Hash -eq $Hash)) { return }
    $file = Join-Path $tmp ([IO.Path]::GetFileName($Target) + '.download')
    Write-Host "Indiriliyor... $Url"
    for ($attempt = 1; $attempt -le 3; $attempt++) {
        try { $client.DownloadFile($Url, $file); break }
        catch { if ($attempt -eq 3) { throw }; Start-Sleep -Seconds 2 }
    }
    if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $Hash) {
        throw "SHA256 dogrulanamadi. Kurulum durduruldu. $Url"
    }
    Move-Item -LiteralPath $file -Destination $Target -Force
}

function Write-JsonFile($Path, $Object) {
    [IO.File]::WriteAllText($Path, ($Object | ConvertTo-Json), $utf8)
}

try {
    foreach ($dir in @($base, $tools, $ext, $tmp)) { [IO.Directory]::CreateDirectory($dir) | Out-Null }
    Get-VerifiedFile 'https://nodejs.org/dist/v24.24.0/win-x64/node.exe' '48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e' "$tools\node.exe"
    Get-VerifiedFile 'https://github.com/yt-dlp/yt-dlp/releases/download/2026.12.12/yt-dlp.exe' '4ecf269cf8d492df9a1e5c8b52658a2b531bb18cb7739045229707fa3d8c76b6' "$tools\yt-dlp.exe"

    if (!(Test-Path "$tools\ffmpeg.exe") -or !(Test-Path "$tools\ffprobe.exe") -or !(Test-Path "$tools\ffmpeg-$ffVersion.ok")) {
        Get-VerifiedFile "https://github.com/GyanD/codexffmpeg/releases/download/$ffVersion/ffmpeg-$ffVersion-essentials_build.zip" 'b9bbbb3acece000cbeec994f856649354e52c773807841e78908374b24d658fd' "$tmp\ffmpeg.zip"
        [IO.Compression.ZipFile]::ExtractToDirectory("$tmp\ffmpeg.zip", "$tmp\ffmpeg")
        foreach ($exe in @('ffmpeg.exe','ffprobe.exe')) {
            $file = Get-ChildItem -LiteralPath "$tmp\ffmpeg" -Recurse -Filter $exe | Select-Object -First 1
            Copy-Item -LiteralPath $file.FullName -Destination "$tools\$exe" -Force
        }
        [IO.File]::WriteAllText("$tools\ffmpeg-$ffVersion.ok", $ffVersion)
    }

    if (!$Regular -and (!(Test-Path $browser) -or !(Test-Path "$base\chrome-$chromeVersion.ok"))) {
        Get-VerifiedFile "https://storage.googleapis.com/chrome-for-testing-public/$chromeVersion/win64/chrome-win64.zip" '15213afbf51b58d415731ad42d53fac7e2151b534c4325c2b14c5899e9ca9f31' "$tmp\chrome.zip"
        [IO.Compression.ZipFile]::ExtractToDirectory("$tmp\chrome.zip", "$tmp\browser")
        Copy-Item -LiteralPath "$tmp\browser\chrome-win64" -Destination $base -Recurse -Force
        [IO.File]::WriteAllText("$base\chrome-$chromeVersion.ok", $chromeVersion)
    }
    Copy-Item -Path "$src\extension\*" -Destination $ext -Force
    Copy-Item -LiteralPath "$src\host\host.mjs","$src\host\host.cmd" -Destination $tools -Force
    $downloads = (Get-ItemProperty -LiteralPath 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders' -ErrorAction SilentlyContinue).'{374DE290-123F-4565-9164-39C4925E467B}'
    if (!$downloads) { $downloads = Join-Path $env:USERPROFILE 'Downloads' }
    $folder = Join-Path ([Environment]::ExpandEnvironmentVariables($downloads)) 'SesAl'
    [IO.Directory]::CreateDirectory($folder) | Out-Null
    Write-JsonFile "$tools\config.json" @{ folder = $folder }
    $manifest = Join-Path $tools "$name.json"
    Write-JsonFile $manifest @{
        name = $name
        description = 'SesAl MP3'
        path = "$tools\host.cmd"
        type = 'stdio'
        allowed_origins = @("chrome-extension://$id/")
    }
    $key = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey("Software\Google\Chrome\NativeMessagingHosts\$name")
    try { $key.SetValue('', $manifest) } finally { $key.Close() }
    Write-Host "MP3 klasoru  $folder"
    if ($Regular) {
        Write-Host "1. chrome://extensions sayfasinda Gelistirici modunu ac."
        Write-Host "2. Paketlenmemis oge yukle secenegine tikla."
        Write-Host "3. Bu klasoru sec  $ext"
        if (!$NoLaunch) {
            try { Start-Process 'chrome.exe' -ArgumentList 'chrome://extensions/' }
            catch { Write-Host 'Chrome icinde chrome://extensions adresini ac.' }
            Start-Process explorer.exe -ArgumentList ('/select,"' + $ext + '"')
        }
    } else {
        $options = '--no-first-run --no-default-browser-check --user-data-dir="' + $base + '\profile" --load-extension="' + $ext + '" "chrome-extension://' + $id + '/popup.html"'
        $shell = New-Object -ComObject WScript.Shell
        $shortcut = $shell.CreateShortcut((Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'SesAl.lnk'))
        $shortcut.TargetPath = $browser
        $shortcut.Arguments = $options
        $shortcut.WorkingDirectory = $base
        $shortcut.Save()
        Write-Host 'Hazir. Bir sonraki sefer masaustundeki SesAl kisayolunu kullan.'
        if (!$NoLaunch) { Start-Process -FilePath $browser -ArgumentList $options }
    }
} finally {
    $client.Dispose()
    if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp -Recurse -Force }
}
