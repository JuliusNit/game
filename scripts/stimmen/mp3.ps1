# WAV-Dateien aus sprechen.py mit Windows-Bordmitteln in MP3 (96 kbit/s, mono, 48 kHz) nach src/story/stimmen umwandeln.
# Nicht 24 kHz: da bleibt der Windows-Encoder immer bei 48 kbit/s, Zischlaute und Höhen klingen dann verzerrt.
param([Parameter(Mandatory)][string]$Wav, [string]$Ziel)
$ErrorActionPreference = 'Stop'
$root = Resolve-Path "$PSScriptRoot\..\.."
$out = if ($Ziel) { (Resolve-Path $Ziel).Path } else { "$root\src\story\stimmen" }
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime] | Out-Null
[Windows.Media.Transcoding.MediaTranscoder, Windows.Media.Transcoding, ContentType = WindowsRuntime] | Out-Null
[Windows.Media.MediaProperties.MediaEncodingProfile, Windows.Media.MediaProperties, ContentType = WindowsRuntime] | Out-Null
[Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime] | Out-Null
$ext = [System.WindowsRuntimeSystemExtensions].GetMethods()
$asOp = ($ext | ? { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$asAct = ($ext | ? { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' })[0]
function Wait-Op($op, $type) { $t = $asOp.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(); $t.Result }
$folder = Wait-Op ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($out)) ([Windows.Storage.StorageFolder])
foreach ($p in Get-ChildItem "$Wav\*.wav") {
  $wav1 = $p.FullName; $n = $p.BaseName
  $src = Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($wav1)) ([Windows.Storage.StorageFile])
  $dst = Wait-Op ($folder.CreateFileAsync("$n.mp3", [Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
  $prof = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3([Windows.Media.MediaProperties.AudioEncodingQuality]::Low)
  $prof.Audio.ChannelCount = 1; $prof.Audio.SampleRate = 48000; $prof.Audio.Bitrate = 96000
  $tc = New-Object Windows.Media.Transcoding.MediaTranscoder
  $r = Wait-Op ($tc.PrepareFileTranscodeAsync($src, $dst, $prof)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
  if (-not $r.CanTranscode) { throw "${n}: $($r.FailureReason)" }
  $asAct.MakeGenericMethod([double]).Invoke($null, @($r.TranscodeAsync())).Wait()
}
