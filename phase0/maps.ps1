$h=@{'User-Agent'='BramptonCityLocalDemo/1.0'}
'asphalt_02','concrete_pavement','aerial_grass_rock','brick_wall_001' | ForEach-Object -Parallel {
$id=$_
$f=Invoke-RestMethod "https://api.polyhaven.com/files/$id" -Headers $using:h
foreach($c in 'Diffuse','nor_gl','arm'){ $item=$f.$c.'1k'.jpg;if($item.url){Invoke-WebRequest $item.url -Headers $using:h -OutFile "phase0/pbr/$id-$c.jpg"} }
}
