param(
    [string]$ProductCsv = (Join-Path $PSScriptRoot 'phase1-products.csv'),
    [string]$PhotoSourceCsv = (Join-Path $PSScriptRoot 'phase1-photo-sources.csv'),
    [string]$OutputCsv = (Join-Path $PSScriptRoot 'phase1-products-with-images.csv'),
    [int]$MaxKilobytes = 30
)

$ErrorActionPreference = 'Stop'
$maxBytes = $MaxKilobytes * 1024
$photosDirectory = Join-Path $PSScriptRoot '..\..\force-app\main\default\staticresources\ProductPhotos'
$photosDirectory = [System.IO.Path]::GetFullPath($photosDirectory)

if (-not (Test-Path -LiteralPath $ProductCsv -PathType Leaf)) {
    throw "Product CSV not found: $ProductCsv"
}
if (-not (Test-Path -LiteralPath $PhotoSourceCsv -PathType Leaf)) {
    throw "Photo source CSV not found: $PhotoSourceCsv"
}

$products = @(Import-Csv -LiteralPath $ProductCsv)
$sources = @(Import-Csv -LiteralPath $PhotoSourceCsv)
if ($products.Count -ne 40) {
    throw "Expected 40 products, found $($products.Count)."
}

$sourceBySku = @{}
foreach ($source in $sources) {
    if ([string]::IsNullOrWhiteSpace($source.SKU)) {
        throw 'Photo source CSV has a blank SKU.'
    }
    if ($sourceBySku.ContainsKey($source.SKU)) {
        throw "Duplicate SKU in photo source CSV: $($source.SKU)"
    }
    if ([string]::IsNullOrWhiteSpace($source.ImageUrl)) {
        throw "Add a direct image URL for SKU $($source.SKU) in $PhotoSourceCsv."
    }
    if ([string]::IsNullOrWhiteSpace($source.SourcePageUrl) -or
        [string]::IsNullOrWhiteSpace($source.UsageLicense)) {
        throw "Add SourcePageUrl and UsageLicense for SKU $($source.SKU)."
    }

    $imageUri = $null
    $pageUri = $null
    if (-not [System.Uri]::TryCreate($source.ImageUrl, [System.UriKind]::Absolute, [ref]$imageUri) -or
        $imageUri.Scheme -notin @('http', 'https')) {
        throw "ImageUrl must be an HTTP or HTTPS URL for SKU $($source.SKU)."
    }
    if (-not [System.Uri]::TryCreate($source.SourcePageUrl, [System.UriKind]::Absolute, [ref]$pageUri) -or
        $pageUri.Scheme -notin @('http', 'https')) {
        throw "SourcePageUrl must be an HTTP or HTTPS URL for SKU $($source.SKU)."
    }
    $sourceBySku[$source.SKU] = $source
}

foreach ($product in $products) {
    if (-not $sourceBySku.ContainsKey($product.SKU__c)) {
        throw "No photo source row found for SKU $($product.SKU__c)."
    }
}
if ($sourceBySku.Count -ne $products.Count) {
    throw 'Photo source CSV must contain exactly one row for each product SKU.'
}

Add-Type -AssemblyName System.Drawing
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
    Where-Object { $_.MimeType -eq 'image/jpeg' } |
    Select-Object -First 1
if ($null -eq $jpegCodec) {
    throw 'Windows JPEG encoder is not available. Run this script in Windows PowerShell.'
}

New-Item -ItemType Directory -Path $photosDirectory -Force | Out-Null
$temporaryFile = [System.IO.Path]::GetTempFileName()
$writtenBytes = 0
$createdCount = 0
$skippedCount = 0

try {
    foreach ($product in $products) {
        $sku = $product.SKU__c
        $destination = Join-Path $photosDirectory ($sku + '.jpg')
        if ((Test-Path -LiteralPath $destination -PathType Leaf) -and
            (Get-Item -LiteralPath $destination).Length -le $maxBytes) {
            $skippedCount++
            continue
        }

        $source = $sourceBySku[$sku]
        Invoke-WebRequest -Uri $source.ImageUrl -OutFile $temporaryFile -TimeoutSec 60

        $sourceImage = [System.Drawing.Image]::FromFile($temporaryFile)
        try {
            $scale = [Math]::Min(1.0, [Math]::Min(320.0 / $sourceImage.Width, 400.0 / $sourceImage.Height))
            $saved = $false

            while (-not $saved -and $scale -ge 0.10) {
                $width = [Math]::Max(1, [int][Math]::Round($sourceImage.Width * $scale))
                $height = [Math]::Max(1, [int][Math]::Round($sourceImage.Height * $scale))
                $bitmap = [System.Drawing.Bitmap]::new($width, $height, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
                $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
                try {
                    $graphics.Clear([System.Drawing.Color]::White)
                    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
                    $graphics.DrawImage($sourceImage, 0, 0, $width, $height)

                    foreach ($quality in @(82, 72, 62, 52, 42, 32, 24, 18, 12, 8, 5)) {
                        $stream = [System.IO.MemoryStream]::new()
                        $encoderParameters = [System.Drawing.Imaging.EncoderParameters]::new(1)
                        $encoderParameters.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new(
                            [System.Drawing.Imaging.Encoder]::Quality,
                            [long]$quality
                        )
                        try {
                            $bitmap.Save($stream, $jpegCodec, $encoderParameters)
                            $bytes = $stream.ToArray()
                        } finally {
                            $encoderParameters.Dispose()
                            $stream.Dispose()
                        }

                        if ($bytes.Length -le $maxBytes) {
                            [System.IO.File]::WriteAllBytes($destination, $bytes)
                            $writtenBytes += $bytes.Length
                            $createdCount++
                            $saved = $true
                            break
                        }
                    }
                } finally {
                    $graphics.Dispose()
                    $bitmap.Dispose()
                }

                if (-not $saved) {
                    $scale *= 0.75
                }
            }

            if (-not $saved) {
                throw "Could not compress $sku below $MaxKilobytes KB."
            }
        } finally {
            $sourceImage.Dispose()
        }
    }
} finally {
    if (Test-Path -LiteralPath $temporaryFile) {
        Remove-Item -LiteralPath $temporaryFile -Force
    }
}

$legacyCompressedCount = 0
$legacyTempFile = [System.IO.Path]::GetTempFileName()
try {
    $oversizedExistingPhotos = @(Get-ChildItem -LiteralPath $photosDirectory -File -Filter '*.jpg' |
        Where-Object { $_.Length -gt $maxBytes })
    foreach ($legacyPhoto in $oversizedExistingPhotos) {
        Copy-Item -LiteralPath $legacyPhoto.FullName -Destination $legacyTempFile -Force
        $sourceImage = [System.Drawing.Image]::FromFile($legacyTempFile)
        $compressedBytes = $null
        try {
            $scale = [Math]::Min(1.0, [Math]::Min(320.0 / $sourceImage.Width, 400.0 / $sourceImage.Height))
            while ($null -eq $compressedBytes -and $scale -ge 0.10) {
                $width = [Math]::Max(1, [int][Math]::Round($sourceImage.Width * $scale))
                $height = [Math]::Max(1, [int][Math]::Round($sourceImage.Height * $scale))
                $bitmap = [System.Drawing.Bitmap]::new($width, $height, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
                $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
                try {
                    $graphics.Clear([System.Drawing.Color]::White)
                    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
                    $graphics.DrawImage($sourceImage, 0, 0, $width, $height)
                    foreach ($quality in @(82, 72, 62, 52, 42, 32, 24, 18, 12, 8, 5)) {
                        $stream = [System.IO.MemoryStream]::new()
                        $encoderParameters = [System.Drawing.Imaging.EncoderParameters]::new(1)
                        $encoderParameters.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new(
                            [System.Drawing.Imaging.Encoder]::Quality,
                            [long]$quality
                        )
                        try {
                            $bitmap.Save($stream, $jpegCodec, $encoderParameters)
                            $bytes = $stream.ToArray()
                        } finally {
                            $encoderParameters.Dispose()
                            $stream.Dispose()
                        }
                        if ($bytes.Length -le $maxBytes) {
                            $compressedBytes = $bytes
                            break
                        }
                    }
                } finally {
                    $graphics.Dispose()
                    $bitmap.Dispose()
                }
                if ($null -eq $compressedBytes) {
                    $scale *= 0.75
                }
            }
        } finally {
            $sourceImage.Dispose()
        }
        if ($null -eq $compressedBytes) {
            throw "Could not compress existing photo $($legacyPhoto.Name) below $MaxKilobytes KB."
        }
        [System.IO.File]::WriteAllBytes($legacyPhoto.FullName, $compressedBytes)
        $legacyCompressedCount++
    }
} finally {
    if (Test-Path -LiteralPath $legacyTempFile) {
        Remove-Item -LiteralPath $legacyTempFile -Force
    }
}

$productsWithImages = foreach ($product in $products) {
    $product.Image_URL__c = '/resource/ProductPhotos/' + $product.SKU__c + '.jpg'
    $product
}
$productsWithImages | Export-Csv -LiteralPath $OutputCsv -NoTypeInformation -Encoding UTF8

Write-Output "Created $createdCount SKU-named JPEGs and skipped $skippedCount valid existing images under $photosDirectory"
Write-Output "Compressed $legacyCompressedCount existing photos over $MaxKilobytes KB without removing them"
Write-Output "Maximum per image: $MaxKilobytes KB; total new image bytes: $writtenBytes"
Write-Output "Prepared import CSV: $OutputCsv"

