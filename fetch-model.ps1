param($id)
$ErrorActionPreference='Stop'
$h=@{'User-Agent'='BramptonCityLocalDemo/1.0'}
$asset=(Invoke-RestMethod https://api.polyhaven.com/files/$id -Headers $h).gltf.'1k'.gltf
$dir="assets/$id"
New-Item -ItemType Directory -Force "$dir/textures" | Out-Null
$files=@{"$id.gltf"=$asset}
$asset.include.PSObject.Properties | ForEach-Object { $files[$_.Name]=$_.Value }
$files.GetEnumerator() | ForEach-Object -Parallel {
 $path=($using:dir)+'/'+$_.Key
 Invoke-WebRequest $_.Value.url -OutFile $path -Headers $using:h -TimeoutSec 90
 if((Get-Item $path).Length -ne $_.Value.size){throw $path}
} -ThrottleLimit 6
