"""Rutas y utilidades de los arquetipos del Quindío."""
import re, unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
# `Bases de datos/` no viaja en git: en un worktree se lee la del repo principal.
_principal = Path(str(RAIZ).split('/.claude/worktrees/')[0])
BD = (RAIZ if (RAIZ / 'Bases de datos' / 'censos-registraduria').exists() else _principal) / 'Bases de datos'
DIR = BD / 'arquetipos-quindio'
RAW = DIR / 'raw'
OUT = DIR / 'publicar'
DEP = '26'
MUNICIPIOS = {'001': 'Armenia', '005': 'Buenavista', '010': 'Calarcá', '020': 'Circasia', '025': 'Córdoba', '030': 'Filandia',
              '040': 'Génova', '050': 'La Tebaida', '060': 'Montenegro', '070': 'Pijao', '080': 'Quimbaya', '090': 'Salento'}
ZONAS_FUERA = {'90', '98'}      # puesto censo y cárceles: no son de ningún barrio


def norm(s):
    s = unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().upper()
    return re.sub(r'\s+', ' ', re.sub(r'[^A-Z0-9 ]', ' ', s)).strip()
