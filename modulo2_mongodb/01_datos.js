// =====================================================================
// Módulo 2 · Carga de datos de cineverse_db
// Ejecutar: ./run.sh m2   (o: mongosh cineverse_db 01_datos.js)
//
// - users:             10 usuarios (U1-U10). Los U1-U6 son los mismos del grafo.
// - media_catalog:     10 películas (M1-M10) del XML del Módulo 1, con reparto
//                      y especificaciones técnicas EMBEBIDOS.
// - playback_sessions: 29 sesiones que REFERENCIAN al usuario (user_id) y a la
//                      película (media_id).
// El script borra y vuelve a crear las colecciones: se puede ejecutar varias veces.
// =====================================================================
db = db.getSiblingDB('cineverse_db');
['users', 'media_catalog', 'playback_sessions'].forEach(c => db.getCollection(c).drop());

// ---------------------------------------------------------------- users
db.users.insertMany([
  {
    "_id": "U1",
    "name": "Carlos",
    "email": "carlos@example.com",
    "country": "MX",
    "plan": "premium",
    "signup_date": ISODate('2025-01-05T00:00:00Z'),
    "preferences": {
      "audio_languages": [
        "es-MX",
        "en-US"
      ],
      "favorite_genres": [
        "Sci-Fi",
        "Aventura"
      ]
    },
    "recent_searches": [
      "odisea",
      "ciencia ficcion",
      "elena rostova",
      "4k hdr"
    ]
  },
  {
    "_id": "U2",
    "name": "Ana",
    "email": "ana@example.com",
    "country": "MX",
    "plan": "estandar",
    "signup_date": ISODate('2025-01-20T00:00:00Z'),
    "preferences": {
      "audio_languages": [
        "es-MX"
      ],
      "favorite_genres": [
        "Sci-Fi",
        "Drama"
      ]
    },
    "recent_searches": [
      "horizonte cero",
      "dramas 2023",
      "rostova"
    ]
  },
  {
    "_id": "U3",
    "name": "Mateo",
    "email": "mateo@example.com",
    "country": "CO",
    "plan": "basico",
    "signup_date": ISODate('2025-02-11T00:00:00Z'),
    "preferences": {
      "audio_languages": [
        "es-MX"
      ],
      "favorite_genres": [
        "Thriller",
        "Sci-Fi"
      ]
    },
    "recent_searches": [
      "cyberpunk",
      "neon tokio"
    ]
  },
  {
    "_id": "U4",
    "name": "Sofia",
    "email": "sofia@example.com",
    "country": "AR",
    "plan": "premium",
    "signup_date": ISODate('2025-03-01T00:00:00Z'),
    "preferences": {
      "audio_languages": [
        "es-MX",
        "pt-BR"
      ],
      "favorite_genres": [
        "Misterio",
        "Thriller"
      ]
    },
    "recent_searches": [
      "ecos del abismo",
      "thriller submarino",
      "tomas ibarra",
      "misterio",
      "cristal"
    ]
  },
  {
    "_id": "U5",
    "name": "Diego",
    "email": "diego@example.com",
    "country": "MX",
    "plan": "estandar",
    "signup_date": ISODate('2025-03-18T00:00:00Z'),
    "preferences": {
      "audio_languages": [
        "es-MX"
      ],
      "favorite_genres": [
        "Thriller",
        "Accion"
      ]
    },
    "recent_searches": [
      "ciudad de cristal"
    ]
  },
  {
    "_id": "U6",
    "name": "Valeria",
    "email": "valeria@example.com",
    "country": "CO",
    "plan": "premium",
    "signup_date": ISODate('2025-04-02T00:00:00Z'),
    "preferences": {
      "audio_languages": [
        "es-MX",
        "en-US"
      ],
      "favorite_genres": [
        "Sci-Fi",
        "Misterio"
      ]
    },
    "recent_searches": [
      "la ultima frecuencia",
      "saturn awards"
    ]
  },
  {
    "_id": "U7",
    "name": "Andrea",
    "email": "andrea@example.com",
    "country": "MX",
    "plan": "basico",
    "signup_date": ISODate('2025-05-14T00:00:00Z'),
    "preferences": {
      "audio_languages": [
        "es-MX"
      ],
      "favorite_genres": [
        "Aventura",
        "Drama"
      ]
    },
    "recent_searches": [
      "peliculas de aventura",
      "mareas de plata",
      "guardian"
    ]
  },
  {
    "_id": "U8",
    "name": "Bruno",
    "email": "bruno@example.com",
    "country": "AR",
    "plan": "estandar",
    "signup_date": ISODate('2025-06-09T00:00:00Z'),
    "preferences": {
      "audio_languages": [
        "es-MX",
        "en-US"
      ],
      "favorite_genres": [
        "Accion",
        "Sci-Fi"
      ]
    },
    "recent_searches": [
      "accion 2026",
      "neon tokio",
      "kenji morita",
      "anime"
    ]
  },
  {
    "_id": "U9",
    "name": "Fernanda",
    "email": "fernanda@example.com",
    "country": "CO",
    "plan": "premium",
    "signup_date": ISODate('2025-07-21T00:00:00Z'),
    "preferences": {
      "audio_languages": [
        "es-MX"
      ],
      "favorite_genres": [
        "Drama",
        "Sci-Fi"
      ]
    },
    "recent_searches": [
      "horizonte cero"
    ]
  },
  {
    "_id": "U10",
    "name": "Gabriel",
    "email": "gabriel@example.com",
    "country": "MX",
    "plan": "basico",
    "signup_date": ISODate('2025-08-30T00:00:00Z'),
    "preferences": {
      "audio_languages": [
        "es-MX"
      ],
      "favorite_genres": [
        "Drama",
        "Romance"
      ]
    },
    "recent_searches": [
      "veracruz",
      "romance",
      "mareas"
    ]
  }
]);

// ---------------------------------------------------------------- media_catalog (embebido)
db.media_catalog.insertMany([
  {
    "_id": "M1",
    "title": "Odisea Interestelar",
    "year": 2024,
    "genres": [
      "Sci-Fi",
      "Aventura"
    ],
    "critic_score": 8.4,
    "duration_min": 142,
    "distributor": "Aurora Films",
    "director": {
      "person_id": "P1",
      "name": "Elena Rostova",
      "award": "Hugo"
    },
    "cast": [
      {
        "person_id": "P10",
        "name": "Mariana Solís",
        "character": "Capitana Ríos"
      },
      {
        "person_id": "P11",
        "name": "Daniel Ortega",
        "character": "Ingeniero Vance"
      }
    ],
    "tech_specs": {
      "video": {
        "resolution": "4K-HDR",
        "codec": "HEVC"
      },
      "audio": [
        {
          "language": "es-MX",
          "format": "Dolby Atmos"
        },
        {
          "language": "en-US",
          "format": "Dolby Atmos"
        }
      ]
    }
  },
  {
    "_id": "M2",
    "title": "Sombras Ciberneticas",
    "year": 2025,
    "genres": [
      "Sci-Fi",
      "Thriller"
    ],
    "critic_score": 7.9,
    "duration_min": 133,
    "distributor": "Nebula Studios",
    "director": {
      "person_id": "P3",
      "name": "Kenji Morita"
    },
    "cast": [
      {
        "person_id": "P15",
        "name": "Lucas Bennett",
        "character": "Agente Kade"
      },
      {
        "person_id": "P16",
        "name": "Aiko Tanaka",
        "character": "Yumi"
      }
    ],
    "tech_specs": {
      "video": {
        "resolution": "4K-HDR",
        "codec": "HEVC"
      },
      "audio": [
        {
          "language": "en-US",
          "format": "Dolby Atmos"
        },
        {
          "language": "ja-JP",
          "format": "5.1"
        }
      ]
    }
  },
  {
    "_id": "M3",
    "title": "Horizonte Cero",
    "year": 2023,
    "genres": [
      "Sci-Fi",
      "Drama"
    ],
    "critic_score": 8.1,
    "duration_min": 128,
    "distributor": "Aurora Films",
    "director": {
      "person_id": "P1",
      "name": "Elena Rostova",
      "award": "Nebula"
    },
    "cast": [
      {
        "person_id": "P12",
        "name": "Renata Uribe",
        "character": "Dra. Kaplan"
      }
    ],
    "tech_specs": {
      "video": {
        "resolution": "1080p",
        "codec": "H.264"
      },
      "audio": [
        {
          "language": "es-MX",
          "format": "Stereo"
        },
        {
          "language": "en-US",
          "format": "5.1"
        }
      ]
    }
  },
  {
    "_id": "M4",
    "title": "Ecos del Abismo",
    "year": 2022,
    "genres": [
      "Thriller",
      "Misterio"
    ],
    "critic_score": 7.2,
    "duration_min": 104,
    "distributor": "Pacifico Distribucion",
    "director": {
      "person_id": "P2",
      "name": "Tomas Ibarra",
      "award": "Ariel"
    },
    "cast": [
      {
        "person_id": "P17",
        "name": "Andrés Cuevas",
        "character": "Buzo Salas"
      }
    ],
    "tech_specs": {
      "video": {
        "resolution": "4K-HDR",
        "codec": "HEVC"
      },
      "audio": [
        {
          "language": "es-MX",
          "format": "5.1"
        },
        {
          "language": "en-US",
          "format": "Dolby Atmos"
        }
      ]
    }
  },
  {
    "_id": "M5",
    "title": "Ciudad de Cristal",
    "year": 2024,
    "genres": [
      "Thriller",
      "Drama"
    ],
    "critic_score": 6.8,
    "duration_min": 98,
    "distributor": "Pacifico Distribucion",
    "director": {
      "person_id": "P4",
      "name": "Lucia Varela"
    },
    "cast": [
      {
        "person_id": "P18",
        "name": "Paula Montes",
        "character": "Inés"
      }
    ],
    "tech_specs": {
      "video": {
        "resolution": "1080p",
        "codec": "H.264"
      },
      "audio": [
        {
          "language": "es-MX",
          "format": "Stereo"
        }
      ]
    }
  },
  {
    "_id": "M6",
    "title": "La Ultima Frecuencia",
    "year": 2025,
    "genres": [
      "Sci-Fi",
      "Misterio"
    ],
    "critic_score": 8.7,
    "duration_min": 117,
    "distributor": "Aurora Films",
    "director": {
      "person_id": "P2",
      "name": "Tomas Ibarra",
      "award": "Saturn"
    },
    "cast": [
      {
        "person_id": "P13",
        "name": "Camila Ferrer",
        "character": "Operadora Luz"
      },
      {
        "person_id": "P14",
        "name": "Iván Medina",
        "character": "Teniente Barrios"
      }
    ],
    "tech_specs": {
      "video": {
        "resolution": "4K-HDR",
        "codec": "AV1"
      },
      "audio": [
        {
          "language": "es-MX",
          "format": "Dolby Atmos"
        },
        {
          "language": "pt-BR",
          "format": "5.1"
        }
      ]
    }
  },
  {
    "_id": "M7",
    "title": "Raices del Desierto",
    "year": 2021,
    "genres": [
      "Drama"
    ],
    "critic_score": 7.5,
    "duration_min": 112,
    "distributor": "Andes Media",
    "director": {
      "person_id": "P5",
      "name": "Martin Quiroga",
      "award": "Goya"
    },
    "cast": [
      {
        "person_id": "P20",
        "name": "Teresa Galindo",
        "character": "Abuela Rosa"
      }
    ],
    "tech_specs": {
      "video": {
        "resolution": "4K-SDR"
      },
      "audio": [
        {
          "language": "es-ES",
          "format": "5.1"
        }
      ],
      "subtitles": [
        "es-MX"
      ]
    }
  },
  {
    "_id": "M8",
    "title": "El Ultimo Guardian",
    "year": 2023,
    "genres": [
      "Accion",
      "Aventura"
    ],
    "critic_score": 7.8,
    "duration_min": 136,
    "distributor": "Andes Media",
    "director": {
      "person_id": "P6",
      "name": "Sebastian Rengifo"
    },
    "cast": [
      {
        "person_id": "P11",
        "name": "Daniel Ortega",
        "character": "Guardián Ares"
      },
      {
        "person_id": "P13",
        "name": "Camila Ferrer",
        "character": "Nara"
      }
    ],
    "tech_specs": {
      "video": {
        "resolution": "4K-HDR"
      },
      "audio": [
        {
          "language": "es-MX",
          "format": "Dolby Atmos"
        },
        {
          "language": "en-US",
          "format": "Dolby Atmos"
        }
      ],
      "subtitles": [
        "pt-BR"
      ]
    }
  },
  {
    "_id": "M9",
    "title": "Neon Tokio",
    "year": 2026,
    "genres": [
      "Sci-Fi",
      "Accion"
    ],
    "critic_score": 6.9,
    "duration_min": 109,
    "distributor": "Nebula Studios",
    "director": {
      "person_id": "P3",
      "name": "Kenji Morita",
      "award": "Annie"
    },
    "cast": [
      {
        "person_id": "P16",
        "name": "Aiko Tanaka",
        "character": "Rei"
      }
    ],
    "tech_specs": {
      "video": {
        "resolution": "4K-HDR",
        "codec": "HEVC"
      },
      "audio": [
        {
          "language": "ja-JP",
          "format": "5.1"
        },
        {
          "language": "en-US",
          "format": "5.1"
        }
      ]
    }
  },
  {
    "_id": "M10",
    "title": "Mareas de Plata",
    "year": 2020,
    "genres": [
      "Drama",
      "Romance"
    ],
    "critic_score": 8.3,
    "duration_min": 121,
    "distributor": "Pacifico Distribucion",
    "director": {
      "person_id": "P4",
      "name": "Lucia Varela",
      "award": "Ariel"
    },
    "cast": [
      {
        "person_id": "P18",
        "name": "Paula Montes",
        "character": "Elena"
      },
      {
        "person_id": "P19",
        "name": "Jorge Lara",
        "character": "Tomás"
      }
    ],
    "tech_specs": {
      "video": {
        "resolution": "1080p",
        "codec": "H.264"
      },
      "audio": [
        {
          "language": "es-MX",
          "format": "5.1"
        }
      ]
    }
  }
]);

// ---------------------------------------------------------------- playback_sessions (referencia)
db.playback_sessions.insertMany([
  {"_id": "S01", "user_id": "U1", "media_id": "M6", "country": "MX", "started_at": ISODate('2026-10-28T03:10:00Z'), "minutes_watched": 95, "device": "smart-tv", "completed": false},
  {"_id": "S02", "user_id": "U1", "media_id": "M6", "country": "MX", "started_at": ISODate('2026-11-02T02:30:00Z'), "minutes_watched": 22, "device": "mobile", "completed": false},
  {"_id": "S03", "user_id": "U1", "media_id": "M8", "country": "MX", "started_at": ISODate('2026-11-10T03:00:00Z'), "minutes_watched": 136, "device": "smart-tv", "completed": true},
  {"_id": "S04", "user_id": "U1", "media_id": "M10", "country": "MX", "started_at": ISODate('2026-11-21T01:45:00Z'), "minutes_watched": 60, "device": "web", "completed": false},
  {"_id": "S05", "user_id": "U2", "media_id": "M1", "country": "MX", "started_at": ISODate('2026-11-03T02:00:00Z'), "minutes_watched": 142, "device": "smart-tv", "completed": true},
  {"_id": "S06", "user_id": "U2", "media_id": "M1", "country": "MX", "started_at": ISODate('2026-11-15T03:20:00Z'), "minutes_watched": 80, "device": "tablet", "completed": false},
  {"_id": "S07", "user_id": "U2", "media_id": "M7", "country": "MX", "started_at": ISODate('2026-11-08T00:40:00Z'), "minutes_watched": 112, "device": "web", "completed": true},
  {"_id": "S08", "user_id": "U3", "media_id": "M2", "country": "CO", "started_at": ISODate('2026-11-05T04:00:00Z'), "minutes_watched": 133, "device": "smart-tv", "completed": true},
  {"_id": "S09", "user_id": "U3", "media_id": "M9", "country": "CO", "started_at": ISODate('2026-11-18T23:15:00Z'), "minutes_watched": 109, "device": "mobile", "completed": true},
  {"_id": "S10", "user_id": "U4", "media_id": "M4", "country": "AR", "started_at": ISODate('2026-11-04T01:00:00Z'), "minutes_watched": 104, "device": "smart-tv", "completed": true},
  {"_id": "S11", "user_id": "U4", "media_id": "M5", "country": "AR", "started_at": ISODate('2026-11-12T22:30:00Z'), "minutes_watched": 45, "device": "mobile", "completed": false},
  {"_id": "S12", "user_id": "U5", "media_id": "M5", "country": "MX", "started_at": ISODate('2026-11-06T02:10:00Z'), "minutes_watched": 98, "device": "web", "completed": true},
  {"_id": "S13", "user_id": "U5", "media_id": "M5", "country": "MX", "started_at": ISODate('2026-11-20T03:00:00Z'), "minutes_watched": 98, "device": "smart-tv", "completed": true},
  {"_id": "S14", "user_id": "U5", "media_id": "M2", "country": "MX", "started_at": ISODate('2026-11-22T01:30:00Z'), "minutes_watched": 70, "device": "mobile", "completed": false},
  {"_id": "S15", "user_id": "U6", "media_id": "M6", "country": "CO", "started_at": ISODate('2026-11-01T02:00:00Z'), "minutes_watched": 117, "device": "smart-tv", "completed": true},
  {"_id": "S16", "user_id": "U6", "media_id": "M6", "country": "CO", "started_at": ISODate('2026-11-09T02:15:00Z'), "minutes_watched": 117, "device": "smart-tv", "completed": true},
  {"_id": "S17", "user_id": "U6", "media_id": "M6", "country": "CO", "started_at": ISODate('2026-11-25T00:50:00Z'), "minutes_watched": 90, "device": "tablet", "completed": false},
  {"_id": "S18", "user_id": "U7", "media_id": "M1", "country": "MX", "started_at": ISODate('2026-11-07T03:30:00Z'), "minutes_watched": 142, "device": "smart-tv", "completed": true},
  {"_id": "S19", "user_id": "U7", "media_id": "M8", "country": "MX", "started_at": ISODate('2026-11-14T02:45:00Z'), "minutes_watched": 136, "device": "smart-tv", "completed": true},
  {"_id": "S20", "user_id": "U7", "media_id": "M10", "country": "MX", "started_at": ISODate('2026-11-27T01:10:00Z'), "minutes_watched": 121, "device": "web", "completed": true},
  {"_id": "S21", "user_id": "U8", "media_id": "M1", "country": "AR", "started_at": ISODate('2026-11-11T21:00:00Z'), "minutes_watched": 100, "device": "mobile", "completed": false},
  {"_id": "S22", "user_id": "U8", "media_id": "M2", "country": "AR", "started_at": ISODate('2026-11-19T02:20:00Z'), "minutes_watched": 133, "device": "smart-tv", "completed": true},
  {"_id": "S23", "user_id": "U8", "media_id": "M9", "country": "AR", "started_at": ISODate('2026-11-26T23:40:00Z'), "minutes_watched": 55, "device": "mobile", "completed": false},
  {"_id": "S24", "user_id": "U9", "media_id": "M3", "country": "CO", "started_at": ISODate('2026-11-13T01:05:00Z'), "minutes_watched": 128, "device": "smart-tv", "completed": true},
  {"_id": "S25", "user_id": "U9", "media_id": "M6", "country": "CO", "started_at": ISODate('2026-11-23T02:35:00Z'), "minutes_watched": 117, "device": "web", "completed": true},
  {"_id": "S26", "user_id": "U9", "media_id": "M8", "country": "CO", "started_at": ISODate('2026-11-29T03:00:00Z'), "minutes_watched": 136, "device": "smart-tv", "completed": true},
  {"_id": "S27", "user_id": "U10", "media_id": "M10", "country": "MX", "started_at": ISODate('2026-11-16T22:00:00Z'), "minutes_watched": 121, "device": "tablet", "completed": true},
  {"_id": "S28", "user_id": "U10", "media_id": "M1", "country": "MX", "started_at": ISODate('2026-11-24T02:50:00Z'), "minutes_watched": 142, "device": "smart-tv", "completed": true},
  {"_id": "S29", "user_id": "U10", "media_id": "M7", "country": "MX", "started_at": ISODate('2026-11-30T00:20:00Z'), "minutes_watched": 40, "device": "mobile", "completed": false}
]);

print('Colecciones de cineverse_db:');
['users', 'media_catalog', 'playback_sessions'].forEach(c =>
  print(`  ${c.padEnd(18)} ${db.getCollection(c).countDocuments()} documentos`)
);
