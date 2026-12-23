# Erzeugt alle Sprachaufnahmen der Story aus src/story/zeilen.json (lokale Windows-Stimme, kein Internet).
#   powershell -ExecutionPolicy Bypass -File scripts/stimmen/sprechen.ps1 [-Nur v01,p01]
# Je Figur: "faktor" verschiebt Tonhoehe und Klangfarbe (WAV wird mit anderer Abtastrate gelesen), "tempo" gleicht das
# Sprechtempo aus, "ton" = Satzmelodie. Den Funk-/Radioklang macht erst das Spiel (src/story/funk.js).
param([string[]]$Nur, [string]$Stimme = 'Stefan')
$ErrorActionPreference = 'Stop'
$root = Resolve-Path "$PSScriptRoot\..\.."
$out = "$root\src\story\stimmen"
$tmp = Join-Path $env:TEMP 'vdc-stimmen'; New-Item -ItemType Directory -Force $tmp | Out-Null
$J = [IO.File]::ReadAllText("$root\src\story\zeilen.json", [Text.Encoding]::UTF8) | ConvertFrom-Json
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime] | Out-Null
[Windows.Media.Transcoding.MediaTranscoder, Windows.Media.Transcoding, ContentType = WindowsRuntime] | Out-Null
[Windows.Media.MediaProperties.MediaEncodingProfile, Windows.Media.MediaProperties, ContentType = WindowsRuntime] | Out-Null
[Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime] | Out-Null
$ext = [System.WindowsRuntimeSystemExtensions].GetMethods()
$asOp = ($ext | ? { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$asAct = ($ext | ? { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' })[0]
function Wait-Op($op, $type) { $t = $asOp.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(); $t.Result }
$S = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$S.Voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | ? { $_.DisplayName -like "*$Stimme*" } | Select-Object -First 1
$inv = [Globalization.CultureInfo]::InvariantCulture
$folder = Wait-Op ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($out)) ([Windows.Storage.StorageFolder])
foreach ($p in $J.zeilen.PSObject.Properties) {
  if ($Nur -and $Nur -notcontains $p.Name) { continue }
  $f = $J.figuren.($p.Value[0]); $text = [Security.SecurityElement]::Escape($p.Value[1])
  $rate = [int][math]::Round(($f.tempo / $f.faktor) * 100 - 100); $rs = $(if ($rate -ge 0) { "+$rate%" } else { "$rate%" })
  $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='de-DE'><prosody rate='$rs' pitch='$($f.ton)'>$text</prosody></speak>"
  $st = Wait-Op ($S.SynthesizeSsmlToStreamAsync($ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $rd = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($st); $ms = New-Object IO.MemoryStream; $rd.CopyTo($ms); $b = $ms.ToArray()
  # Abtastrate im WAV-Kopf (Byte 24) und Byterate (28) mit dem Faktor umschreiben
  $sr = [BitConverter]::ToInt32($b, 24); $nr = [int]($sr * $f.faktor); $ba = [BitConverter]::ToInt16($b, 32)
  [BitConverter]::GetBytes($nr).CopyTo($b, 24); [BitConverter]::GetBytes([int]($nr * $ba)).CopyTo($b, 28)
  $wav = "$tmp\$($p.Name).wav"; [IO.File]::WriteAllBytes($wav, $b)
  $src = Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($wav)) ([Windows.Storage.StorageFile])
  $dst = Wait-Op ($folder.CreateFileAsync("$($p.Name).mp3", [Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
  $prof = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3([Windows.Media.MediaProperties.AudioEncodingQuality]::Low)
  $prof.Audio.ChannelCount = 1; $prof.Audio.SampleRate = 24000; $prof.Audio.Bitrate = 48000
  $tc = New-Object Windows.Media.Transcoding.MediaTranscoder
  $r = Wait-Op ($tc.PrepareFileTranscodeAsync($src, $dst, $prof)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
  if (-not $r.CanTranscode) { throw "$($p.Name): $($r.FailureReason) ($sr Hz)" }
  $asAct.MakeGenericMethod([double]).Invoke($null, @($r.TranscodeAsync())).Wait()
  "{0} {1:n1}s {2}Hz" -f $p.Name, (($b.Length - 44) / ($nr * $ba)), $sr
}
