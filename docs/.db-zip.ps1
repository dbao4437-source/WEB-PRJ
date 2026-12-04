param([string]$Document, [string]$Replacement)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$xml = [Xml.XmlDocument]::new()
$xml.Load($Replacement)
$archive = [IO.Compression.ZipFile]::Open($Document, [IO.Compression.ZipArchiveMode]::Update)
try {
  $archive.GetEntry('word/document.xml').Delete()
  [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $Replacement, 'word/document.xml', [IO.Compression.CompressionLevel]::Optimal)
} finally {
  $archive.Dispose()
}
