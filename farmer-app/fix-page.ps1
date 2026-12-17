$ErrorActionPreference = 'Stop'

$path = Join-Path $PWD 'src\app\farmer\products\page.tsx'
$src = Get-Content -Raw -Path $path

# Normalize newlines so matching is stable.
$NL = "`n"
$src = $src -replace "\r\n", $NL

# Pull the head up to and including the return( line.
$headMarker = "  return (" + $NL
$headIdx = $src.IndexOf($headMarker)
if ($headIdx -lt 0) { throw "return ( not found" }
$head = $src.Substring(0, $headIdx + $headMarker.Length)

# Pull the tail starting at the final component close brace.
$tailMarker = "}" + $NL
$tailIdx = $src.LastIndexOf($tailMarker)
if ($tailIdx -lt 0) { throw "final } not found" }
$tail = $src.Substring($tailIdx)

# Middle piece is the JSX return body. Replace many small issues globally:
$body = $src.Substring($headIdx + $headMarker.Length, $tailIdx - ($headIdx + $headMarker.Length))

# 1) Collapse excess blank lines in the return body (but keep one blank line between blocks).
$body = $body -replace "(?<=\S)\s*\n\s*\n\s*\n", "`n`n"

# 2) Fix the image upload wrapper where the flex-1 div was over-indented.
$body = $body -replace '                      />\s*\n\s*                  </div>\s*\n\s*                </div>\s*\n\s*                <Button', '                      />`n                  </div>`n                </div>`n                <Button'

# 3) Ensure image preview block has correct starting brace depth.
$body = $body -replace '              </div>\s*\n\s*\n\s*              \{formData\.imagePreview', '              </div>`n`n              {formData.imagePreview'

# 4) Trim stray leading spaces on the empty-products block.
$body = $body -replace '(?m)^\s*\{filteredProducts\.length === 0', '{filteredProducts.length === 0'

# 5) Force consistent final close sequence exactly once.
$body = ($body -split "`n" | Where-Object { $_.Trim() -ne '' }) -join "`n"
# Ensure one trailing newline before tail.
$body = $body.TrimEnd() + $NL

$new = $head + $body + $tail

Set-Content -Path $path -Value $new -NoNewline -Encoding UTF8
Write-Host 'done'
