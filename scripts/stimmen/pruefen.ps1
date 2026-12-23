# Gegenprobe: hört jede WAV mit der deutschen Windows-Spracherkennung ab und schreibt den erkannten Text als JSON
#   powershell -ExecutionPolicy Bypass -File scripts/stimmen/pruefen.ps1 -Wav <Ordner> [-Teil 0 -Von 4]
# Mit -Teil/-Von laufen mehrere Prozesse nebeneinander (jeder nimmt jede -Von-te Datei).
param([Parameter(Mandatory)][string]$Wav, [int]$Teil = 0, [int]$Von = 1)
Add-Type -AssemblyName System.Speech
$alle = @(Get-ChildItem "$Wav\*.wav" | Sort-Object Name); $aus = @{}
for ($i = $Teil; $i -lt $alle.Count; $i += $Von) {
  $e = New-Object System.Speech.Recognition.SpeechRecognitionEngine ([Globalization.CultureInfo]'de-DE')
  $e.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar))
  $e.SetInputToWaveFile($alle[$i].FullName); $t = @()
  try { while ($r = $e.Recognize()) { $t += $r.Text } } catch { }
  $aus[$alle[$i].BaseName] = ($t -join ' '); $e.Dispose()
}
[IO.File]::WriteAllText("$Wav\text$Teil.json", ($aus | ConvertTo-Json), (New-Object Text.UTF8Encoding $false))
