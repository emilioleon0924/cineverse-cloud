(:
  XQuery FLWOR: películas con calificación crítica mayor a 7.5,
  ordenadas descendentemente por año de estreno (y por calificación en caso de empate).
  La salida es un arreglo JSON con la misma estructura que los documentos
  de la colección media_catalog, lista para importarse en MongoDB:

    mongoimport --db cineverse_db --collection media_catalog --jsonArray --file ingesta_media_catalog.json
:)
declare option output:method "json";
declare option output:indent "yes";

array {
  for $p in //pelicula
  let $cal := xs:decimal($p/calificacion_critica)
  let $d := $p/director
  where $cal > 7.5
  order by xs:integer($p/anio) descending, $cal descending
  return map {
    '_id': string($p/@id),
    'title': string($p/titulo),
    'year': xs:integer($p/anio),
    'genres': array { $p/generos/genero ! string(.) },
    'critic_score': $cal,
    'duration_min': xs:integer($p/duracion_min),
    'distributor': string($p/../@nombre),
    'director': map:merge((
      map { 'person_id': string($d/@id), 'name': string($d) },
      if ($d/@premio) then map { 'award': string($d/@premio) } else ()
    )),
    'cast': array {
      for $a in $p/reparto/actor
      return map { 'person_id': string($a/@id), 'name': string($a), 'character': string($a/@personaje) }
    },
    'tech_specs': map:merge((
      map {
        'video': map:merge((
          map { 'resolution': string($p/especificaciones/video/@resolucion) },
          if ($p/especificaciones/video/@codec)
          then map { 'codec': string($p/especificaciones/video/@codec) } else ()
        )),
        'audio': array {
          for $au in $p/especificaciones/audio
          return map { 'language': string($au/@idioma), 'format': string($au/@formato) }
        }
      },
      if ($p/especificaciones/subtitulos)
      then map { 'subtitles': array { $p/especificaciones/subtitulos ! string(@idioma) } } else ()
    ))
  }
}
