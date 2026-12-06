# ほしピク (Hoshi Piku)

## Subir a GitHub Pages
1. Crea un repositorio público llamado `hoshipiku`.
2. "Add file" → "Upload files" y sube TODOS los archivos sueltos (no el zip). Commit.
3. Settings → Pages → Source: "Deploy from a branch" → `main` / `(root)` → Save.
4. En unos minutos: https://TU-USUARIO.github.io/hoshipiku/

## Agregar un filtro público
1. Sube las imágenes (PNG sin fondo), ej: `miku-1.png`, `miku-2.png`.
2. Edita `filtros.json`, pon una coma después del último filtro y agrega:

    {
      "id": "miku",
      "nombre": "Miku",
      "buscar": "miku ミク",
      "color": "#7fd6d0",
      "fondo": "lunares",
      "poses": ["miku-1.png", "miku-2.png"],
      "decos": ["corazon", "estrella", "mono", "ventana"]
    }

- fondo: cuadros, lunares, corazones, liso, o el nombre de tu imagen (ej. `miku-fondo.png`)
- Para más poses de Yidhari: sube `yidhari-2.png`, etc. y agrégalas en "poses".

## Si ya habías subido la versión anterior
Vuelve a subir TODOS los archivos (reemplazan a los viejos). Borra el icono de la pantalla de inicio y agrégalo de nuevo.

## Sonido de la foto
Ya trae un clic de cámara. Para usar el tuyo, sube un audio corto llamado exactamente `sonido.mp3` junto a `index.html`.

## Notas
- La cámara solo funciona en https (GitHub Pages lo es).
- "Mis filtros" se guarda solo en el dispositivo de cada persona.
- Usa arte que tengas permiso de publicar y da crédito al artista.
