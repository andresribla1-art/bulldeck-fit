#!/usr/bin/env python3
"""Integra RepDB (github.com/RepDB/exercise-dataset, LICENSE-DATA.md) en guia.js.

Uso:  python3 tools/mkrepdb.py [ruta_al_dataset_extraido]
      (por defecto /tmp/repdb/exercise-dataset-main; necesita images/flat/*.webp y exercises.json)

Qué hace:
- Parte del guia.js actual: las entradas Everkinetic quedan como respaldo.
- Para cada ejercicio de Felix mapeado a RepDB, sustituye su entrada en GUIA.m
  por el id de RepDB y añade el par inicio/pico procesado a GUIA.img.
- Procesado de color (la app muestra las ilustraciones con filtro invert(1) y
  mezcla screen sobre el fondo oscuro, ver head.html: img.ink):
  se segmenta la figura del fondo celeste de RepDB, se desatura ~45 % y se
  atenúa el brillo ~8 %, y se guarda PRE-INVERTIDA sobre blanco para que en
  pantalla se vea la figura atenuada sobre la superficie oscura de la app.
- La pose "end" de cada entrada es la de PICO (es la que usa thumb()).
- Equivalencias no exactas llevan la marca de variante (segundo elemento 1 en
  GUIA.m), igual que hacía mkguia.py con Everkinetic.
"""
import base64, io, json, math, os, sys, unicodedata
from PIL import Image, ImageChops

SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/repdb/exercise-dataset-main'
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# nombre de Felix -> (id RepDB, es_variante)
MAP = {
 # Pecho
 "Press de banca": ("bench-press", 0), "Press inclinado con barra": ("incline-bench-press", 0),
 "Press declinado con barra": ("decline-bench-press-barbell", 0), "Floor press con barra": ("floor-press", 0),
 "Press de banca con mancuernas": ("db-bench-press", 0), "Press inclinado con mancuernas": ("incline-db-press", 0),
 "Press declinado con mancuernas": ("decline-bench-press", 0), "Floor press con mancuernas": ("dumbbell-floor-press", 0),
 "Aperturas con mancuernas": ("db-fly", 0), "Aperturas inclinadas con mancuernas": ("incline-dumbbell-fly", 0),
 "Svend press": ("db-svend-press", 0), "Press de banca en Smith": ("smith-machine-bench-press", 0),
 "Press inclinado en Smith": ("smith-machine-incline-bench-press", 0), "Press declinado en Smith": ("smith-machine-decline-bench-press", 0),
 "Press de pecho en máquina": ("chest-press-machine", 0), "Press inclinado en máquina": ("chest-press-machine", 1),
 "Press declinado en máquina": ("smith-machine-decline-bench-press", 1), "Pec deck": ("pec-deck", 0),
 "Aperturas en polea": ("cable-fly", 0), "Cruce de poleas de arriba abajo": ("cable-fly", 1),
 "Cruce de poleas de abajo arriba": ("cable-fly", 1), "Flexiones": ("push-up", 0),
 "Fondos en paralelas lastrados": ("weighted-dips", 0), "Flexiones pliométricas": ("plyo-push-up", 0),
 # Espalda
 "Dominadas": ("pull-up", 0), "Dominadas supinas": ("chin-ups", 0), "Dominadas agarre neutro": ("neutral-grip-pull-ups", 0),
 "Dominadas agarre ancho": ("wide-grip-pull-ups", 0), "Remo invertido": ("inverted-row", 0),
 "Dominadas lastradas": ("weighted-pull-up", 0), "Jalón al pecho": ("lat-pulldown", 0),
 "Jalón agarre neutro": ("v-bar-lat-pulldown", 0), "Jalón agarre supino": ("reverse-grip-lat-pulldown", 0),
 "Remo en polea baja": ("seated-cable-row", 0), "Pullover en polea": ("straight-arm-pulldown", 1),
 "Face pull": ("face-pull", 0), "Remo con barra": ("barbell-row", 0), "Remo Pendlay": ("pendlay-row", 0),
 "Remo en T": ("t-bar-row", 0), "Peso muerto": ("deadlift", 0),
 "Remo con mancuerna a una mano": ("single-arm-db-row", 0), "Remo chest-supported con mancuernas": ("chest-supported-db-row", 0),
 "Landmine row": ("t-bar-row", 1), "Extensión de Espalda (Hiperextensión con peso)": ("back-extension", 0),
 "Pullover con mancuerna": ("db-pullover", 0), "Remo chest-supported en máquina": ("chest-supported-machine-row", 0),
 # Hombros
 "Press militar": ("ohp", 0), "Push press": ("push-press", 0), "Encogimientos con barra": ("shrug", 0),
 "Press de hombro con mancuernas": ("dumbbell-shoulder-press", 0), "Arnold press": ("arnold-press", 0),
 "Elevaciones laterales": ("lateral-raise", 0), "Elevaciones frontales": ("dumbbell-front-raise", 0),
 "Pájaros": ("dumbbell-reverse-fly", 0), "Encogimientos con mancuernas": ("db-shrug", 0),
 "Press de hombro en máquina": ("machine-shoulder-press", 0), "Elevaciones laterales en polea": ("cable-lateral-raise", 1),
 "Pull apart con banda": ("band-pull-apart", 0),
 # Landmine
 "Landmine press a una mano de pie": ("one-arm-landmine-press", 0), "Landmine press arrodillado": ("one-arm-landmine-press", 1),
 "Landmine press half-kneeling": ("one-arm-landmine-press", 1), "Estocada isométrica con landmine": ("isometric-split-squat", 1),
 # Bíceps y tríceps
 "Curl con barra": ("barbell-curl", 0), "Curl predicador con barra": ("barbell-preacher-curl", 0),
 "Curl con mancuernas": ("bicep-curl", 0), "Curl martillo": ("hammer-curl", 0),
 "Curl inclinado con mancuernas": ("incline-db-curl", 0), "Curl en polea": ("cable-curl", 0),
 "Extensión de tríceps en polea": ("tricep-pushdown", 0), "Extensión de tríceps sobre la cabeza": ("cable-overhead-tricep-extension", 0),
 "Press francés": ("ez-bar-lying-tricep-extension", 0), "Press cerrado": ("close-grip-bench-press", 0), "Fondos": ("dips", 0),
 # Piernas y glúteos
 "Sentadilla": ("squat", 0), "Sentadilla frontal": ("front-squat", 0), "Sentadilla a cajón": ("barbell-box-squat", 0),
 "Peso muerto rumano": ("romanian-deadlift", 0), "Zancadas con barra": ("barbell-lunge", 0),
 "Peso muerto con trap bar": ("hex-bar-deadlift", 0), "Sentadilla búlgara": ("bulgarian-split-squat", 0),
 "Split squat": ("split-squat", 0), "Prensa": ("leg-press", 0), "Hack squat": ("hack-squat", 0),
 "Curl femoral": ("leg-curl", 0), "Extensión de cuádriceps": ("leg-extension", 0),
 "Elevación de talones": ("standing-calf-raise", 0), "Hip thrust": ("hip-thrust", 0),
 "Caminata lateral con banda": ("banded-lateral-walk", 0), "Nordic curl": ("nordic-hamstring-curl", 0),
 "Sled push": ("sled-push", 0), "Sled pull": ("sled-row", 1), "Box jump": ("box-jump", 0),
 "Salto vertical": ("jump-squat", 1),
 # Full body y core
 "Farmer's walk": ("dumbbell-farmers-walk", 0), "Plank": ("plank", 0), "RKC plank": ("plank", 1),
 "Side plank": ("side-plank", 0), "Copenhagen plank": ("copenhagen-plank", 0), "Dead bug": ("dead-bug", 0),
 "Elevación de piernas": ("lying-leg-raise", 0), "Elevaciones de piernas colgado": ("hanging-leg-raise", 0),
 "Ab wheel": ("ab-wheel-rollout", 0), "Pallof press": ("cable-pallof-press", 0), "Crunch en polea": ("cable-crunch", 0),
 "Pallof hold con banda": ("banded-pallof-press", 1),
 # Ejercicios propios de Felix (fuera del catálogo base)
 "Abdominal Corto (Máquina)": ("machine-seated-crunch", 0), "Abdominal Corto en Banco Declinado": ("decline-crunch", 0),
 "Abducción de Cadera (Máquina)": ("hip-abduction", 0), "Aducción de Cadera (Máquina)": ("hip-adduction", 0),
 "Aperturas de Pecho Sentado (Cable)": ("cable-fly", 1), "Curl Martillo (Cable)": ("cable-hammer-curl", 0),
 "Curl Martillo Inclinado Sentado (Mancuerna)": ("incline-hammer-curl", 0), "Curl con Barra EZ": ("ez-bar-curl", 0),
 "Curl de Pierna Sentado": ("seated-leg-curl", 0), "Curl predicador (mancuerna)": ("one-arm-dumbbell-preacher-curl", 0),
 "Curl predicador (máquina)": ("machine-preacher-curl", 0), "Elevación Lateral a un Brazo (Cable)": ("cable-lateral-raise", 0),
 "Elevación de Gemelos Sentado": ("seated-calf-raise", 0), "Elevación de Gemelos a Una Pierna (Máquina)": ("single-leg-calf-raise", 1),
 "Elevación de Gemelos de Pie (Máquina)": ("standing-calf-raise", 0), "Empuje de Cadera (Máquina)": ("plate-loaded-glute-drive", 0),
 "Extensión de Muñeca Sentado (Barra)": ("barbell-wrist-curl", 0), "Extensión de Tríceps a un Brazo (Cable)": ("single-arm-tricep-pushdown", 0),
 "Jalón al Pecho (Máquina)": ("lat-pulldown", 0), "Jalón al Pecho - Agarre Cerrado (Cable)": ("close-grip-lat-pulldown", 0),
 "Jalón al Pecho a Un Brazo": ("one-arm-lat-pulldown", 0), "Jalón con cuerda de brazos rectos": ("straight-arm-pulldown", 1),
 "Jalón de Tríceps en Polea": ("tricep-pushdown", 0), "Jalón de dorsales con brazos rectos (polea)": ("straight-arm-pulldown", 0),
 "Jalón de tríceps con cuerda": ("tricep-pushdown", 1), "Press de Piernas": ("leg-press", 0),
 "Puente parcial de glúteos (con barra)": ("barbell-glute-bridge", 0), "Remo Inclinado con Apoyo de Pecho (Mancuerna)": ("chest-supported-db-row", 0),
 "Remo Iso-Lateral": ("chest-supported-machine-row", 1), "Remo Sentado (Máquina)": ("chest-supported-machine-row", 0),
 "Remo Sentado con Agarre en V (Cable)": ("seated-cable-row", 0), "Remo Sentado con Cable - Agarre Recto": ("seated-cable-row", 1),
 "Remo a Un Brazo (Cable)": ("one-arm-seated-cable-row", 0), "Rodillas al Pecho en Barras Paralelas": ("captains-chair-knee-raise", 0),
 "Vuelos Posteriores (Cable)": ("cable-reverse-fly", 0), "Vuelos Posteriores (Máquina)": ("machine-reverse-fly", 0),
}
# Sin equivalente RepDB aceptable (conservan respaldo Everkinetic o el esquema SVG):
# Flexiones lastradas, Landmine press con banda, Rotación con landmine, Punch rotacional con landmine,
# Hold antirrotación con landmine y banda, Landmine squat to press, Landmine con banda squat to press,
# Salto con trap bar, Broad jump, Depth jump, Skater bounds, Yoke carry, Zercher carry, Curl con disco,
# Extensión de Cuello Acostado, Flexiones de Cuello Acostado, Press de Pantorrilla (Máquina) (se queda Everkinetic 0273).

def plain(t):
    return ''.join(c for c in unicodedata.normalize('NFD', t) if not '\u0300' <= c <= '\u036f').lower()

def alpha_mask(im):
    """Máscara de la figura: distancia al color de fondo (esquinas)."""
    w, h = im.size
    px = im.load()
    corners = [px[2, 2], px[w - 3, 2], px[2, h - 3], px[w - 3, h - 3]]
    bg = tuple(sorted(c[i] for c in corners)[1] for i in range(3))
    diff = ImageChops.difference(im, Image.new('RGB', im.size, bg))
    r, g, b = diff.split()
    d = ImageChops.lighter(ImageChops.lighter(r, g), b)
    T0, T1 = 10, 48
    return d.point(lambda v: 0 if v <= T0 else 255 if v >= T1 else (v - T0) * 255 // (T1 - T0))

def desat_dim(im, keep=0.55, bright=0.92):
    gray = im.convert('L')
    out = []
    for ch in im.split():
        t1 = ImageChops.multiply(ch, Image.new('L', im.size, round(255 * keep * bright)))
        t2 = ImageChops.multiply(gray, Image.new('L', im.size, round(255 * (1 - keep) * bright)))
        out.append(ImageChops.add(t1, t2))
    return Image.merge('RGB', out)

def process_pair(paths):
    """Procesa inicio/pico (o main) con recorte común; devuelve data URIs [inicio, pico]."""
    ims = [Image.open(p).convert('RGB') for p in paths]
    masks = [alpha_mask(im) for im in ims]
    boxes = [m.point(lambda v: 255 if v > 20 else 0).getbbox() for m in masks]
    x0 = min(b[0] for b in boxes); y0 = min(b[1] for b in boxes)
    x1 = max(b[2] for b in boxes); y1 = max(b[3] for b in boxes)
    W, H = ims[0].size
    pad = int(max(x1 - x0, y1 - y0) * 0.05) + 4
    x0 = max(0, x0 - pad); y0 = max(0, y0 - pad); x1 = min(W, x1 + pad); y1 = min(H, y1 + pad)
    side = max(x1 - x0, y1 - y0)
    uris = []
    for im, m in zip(ims, masks):
        fig = desat_dim(im)
        inv = ImageChops.invert(fig)                      # pre-invertida: la app invierte al mostrar
        stored = Image.composite(inv, Image.new('RGB', im.size, (255, 255, 255)), m)
        canvas = Image.new('RGB', (side, side), (255, 255, 255))
        canvas.paste(stored.crop((x0, y0, x1, y1)), ((side - (x1 - x0)) // 2, (side - (y1 - y0)) // 2))
        canvas = canvas.resize((352, 352), Image.LANCZOS)
        o = io.BytesIO(); canvas.save(o, 'WEBP', quality=68, method=6)
        uris.append('data:image/webp;base64,' + base64.b64encode(o.getvalue()).decode())
    return uris

def main():
    meta = {e['id']: e for e in json.load(open(os.path.join(SRC, 'exercises.json')))['exercises']}
    guia_path = os.path.join(REPO, 'guia.js')
    raw = open(guia_path).read()
    G = json.loads(raw.split('window.GUIA=', 1)[1].rstrip().rstrip(';'))
    cache = {}
    n_var = 0
    for name, (rid, var) in MAP.items():
        if rid not in cache:
            flat = meta[rid]['images']['flat']
            base = os.path.join(SRC, 'images', 'flat')
            if 'start' in flat:
                paths = [os.path.join(SRC, flat['start']), os.path.join(SRC, flat['peak'])]
            else:
                paths = [os.path.join(SRC, flat['main'])] * 2
            uris = process_pair(paths)
            cache[rid] = [meta[rid]['name_en']] + uris
            G['img'][rid] = cache[rid]
        G['m'][plain(name)] = [rid, 1] if var else [rid]
        n_var += var
    # Poda de imágenes Everkinetic que ya nadie referencia
    used_ids = {v[0] for v in G['m'].values()}
    G['img'] = {k: v for k, v in G['img'].items() if k in used_ids}
    head = ('// Ilustraciones RepDB (github.com/RepDB/exercise-dataset), licencia en LICENSE-DATA.md del dataset:\n'
            '// uso gratuito en apps con crédito «Exercise data by RepDB (repdb.co)». Procesadas: figura desaturada\n'
            '// y pre-invertida sobre blanco, WebP reducido; la app las invierte al mostrarlas sobre fondo oscuro.\n'
            '// Respaldo: Everkinetic (github.com/everkinetic/data), CC BY-SA 4.0, convertidas a WebP en gris.\n')
    open(guia_path, 'w').write(head + 'window.GUIA=' + json.dumps(G, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(f'mapeados RepDB: {len(MAP)} (variantes: {n_var}), ids RepDB únicos: {len(cache)}, img totales: {len(G["img"])}, m: {len(G["m"])}')

if __name__ == '__main__':
    main()
