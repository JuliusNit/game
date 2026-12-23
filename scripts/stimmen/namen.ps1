# Prüft, wie die Namen ausgesprochen sind: hört jede WAV gegen den bekannten Satz mit mehreren Aussprachen je Name ab.
#   powershell -ExecutionPolicy Bypass -File scripts/stimmen/namen.ps1 -Wav <Ordner>     (Dateien <id>.wav oder <id>-<n>.wav)
# Ausgabe je Datei: beste Aussprache und Abstand zur zweitbesten. Richtig sind Mielo, Woss (Wunsch Julius), Krähen.
param([Parameter(Mandatory)][string]$Wav)
Add-Type -AssemblyName System.Speech
$Z = ([IO.File]::ReadAllText("$PSScriptRoot\..\..\src\story\zeilen.json", [Text.Encoding]::UTF8) | ConvertFrom-Json).zeilen
$ae = [string][char]0xE4
$namen = [ordered]@{ 'Milos' = 'Mielos', 'Mailos', 'Mehlos', 'Millos'; 'Milo' = 'Mielo', 'Mailo', 'Mehlo', 'Millo'; 'Voss' = 'Foss', 'Woss', 'Fohs', 'Wohs'; "Kr${ae}hen" = "Kr${ae}hen", 'Krahen', 'Kreien', 'Kron' }
foreach ($f in Get-ChildItem "$Wav\*.wav" | Sort-Object Name) {
  $id = $f.BaseName -replace '-\w+$', ''; if (-not $Z.$id) { continue }
  $text = $Z.$id[1] -replace '[^\w ]', ' ' -replace '\s+', ' '
  foreach ($n in $namen.Keys) {
    if ($text -cnotmatch "\b$n\b") { continue }
    $e = New-Object System.Speech.Recognition.SpeechRecognitionEngine ([Globalization.CultureInfo]'de-DE')
    $i = 0
    foreach ($a in $namen[$n]) {
      $g = New-Object System.Speech.Recognition.Grammar (New-Object System.Speech.Recognition.GrammarBuilder ($text -creplace "\b$n\b", $a))
      $g.Name = $a; $e.LoadGrammar($g); $i++
    }
    $e.MaxAlternates = 10; $e.EndSilenceTimeout = [TimeSpan]::FromSeconds(1.5); $e.EndSilenceTimeoutAmbiguous = [TimeSpan]::FromSeconds(1.5)
    $e.SetInputToWaveFile($f.FullName); $r = $null; try { $r = $e.Recognize() } catch { }
    if ($r) { $p = @($r.Alternates | Sort-Object Confidence -Descending | ForEach-Object { '{0} {1:0.00}' -f $_.Grammar.Name, $_.Confidence }) ; "$($f.BaseName) ${n}: $($p -join ' | ')" } else { "$($f.BaseName) ${n}: nicht erkannt" }
    $e.Dispose()
  }
}
