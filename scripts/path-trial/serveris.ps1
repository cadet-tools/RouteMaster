# Serves the trial folder on this computer only (localhost). ASCII only: Windows PowerShell 5.1 reads this file as ANSI.
param([int]$Port = 8765, [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'RouteMaster'))
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json'
    '.webmanifest' = 'application/manifest+json'; '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.ico' = 'image/x-icon'; '.woff2' = 'font/woff2'; '.txt' = 'text/plain; charset=utf-8' }
$address = "http://localhost:$Port/RouteMaster/"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
try { $listener.Start() } catch {
    Write-Host "Port $Port is busy. The trial may already be running: $address"
    if (-not $NoBrowser) { Start-Process $address; Start-Sleep 5 }
    exit 1
}
Write-Host "RouteMaster izmeginajums: $address"
Write-Host 'Lai beigtu, aizver so logu.'
if (-not $NoBrowser) { Start-Process $address }
while ($listener.IsListening) {
    $context = $listener.GetContext()
    $response = $context.Response
    try {
        $response.Headers['Cache-Control'] = 'no-cache'
        $path = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath)
        if ($path -eq '/' -or $path -eq '/RouteMaster') { $response.Redirect($address); continue }
        $file = $null
        if ($path.StartsWith('/RouteMaster/')) {
            $file = [IO.Path]::GetFullPath((Join-Path $root $path.Substring(13)))
            if (Test-Path -LiteralPath $file -PathType Container) {
                if (-not $path.EndsWith('/')) { $response.Redirect("http://localhost:$Port$path/" + $context.Request.Url.Query); continue }
                $file = Join-Path $file 'index.html'
            }
        }
        if ($file -and $file.StartsWith($root + [IO.Path]::DirectorySeparatorChar) -and (Test-Path -LiteralPath $file -PathType Leaf)) {
            $type = $types[[IO.Path]::GetExtension($file).ToLowerInvariant()]
            if ($type) { $response.ContentType = $type } else { $response.ContentType = 'application/octet-stream' }
            $bytes = [IO.File]::ReadAllBytes($file)
            $response.ContentLength64 = $bytes.Length
            if ($context.Request.HttpMethod -ne 'HEAD') { $response.OutputStream.Write($bytes, 0, $bytes.Length) }
        } else { $response.StatusCode = 404 }
    } catch { try { $response.StatusCode = 500 } catch { } } finally { try { $response.Close() } catch { } }
}
