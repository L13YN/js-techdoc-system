$ErrorActionPreference = "Stop"
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
  throw "Node.js is not found in PATH. Install Node.js or add node.exe to PATH."
}
$node = $nodeCmd.Source

Write-Host "1) Running unit tests..."
& $node ".\tests\runTests.js"
if ($LASTEXITCODE -ne 0) {
  throw "Unit tests failed with exit code $LASTEXITCODE."
}

Write-Host "2) Generating technical descriptions..."
& $node ".\scripts\generateDescriptions.js"
if ($LASTEXITCODE -ne 0) {
  throw "Description generation failed with exit code $LASTEXITCODE."
}

Write-Host "3) Running experiments and evaluation..."
& $node ".\scripts\runExperiments.js"
if ($LASTEXITCODE -ne 0) {
  throw "Experiment run failed with exit code $LASTEXITCODE."
}

Write-Host "Done. Check .\results folder."
