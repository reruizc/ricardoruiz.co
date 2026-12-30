#!/usr/bin/env python3
"""Puente local del monitor de alcaldías: deja que la página pida el «Análisis del día» a la IA de este Mac.

La página (https://ricardoruiz.co/monitor-alcaldias.html) no puede hablar con Ollama; habla con
este servicio, que solo escucha en 127.0.0.1:8377 y solo sabe hacer dos cosas:

    GET  /estado                       → {"ok": true, "ocupado": "cali" | null}
    POST /analisis {ciudad, dias}      → arranca el análisis (1 o 2 días) y responde de una
    GET  /analisis?ciudad=cali         → {"estado": "leyendo" | "listo" | "error", "resultado": {...}}

No recibe instrucciones para el modelo: la página manda una ciudad y un número, nada más.
Solo atiende a la página del sitio (cabecera Origin); a cualquier otra le responde 403.
Lo mantiene vivo launchd (co.ricardoruiz.monitor-puente). El modelo se enciende al pedir y se
descarga solo a los 15 minutos sin uso; si la lectura de Caudal está corriendo, se turnan.
"""
import json, subprocess, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[1]
PUERTO = 8377
PY = '/opt/homebrew/bin/python3.14'
ORIGENES = ('https://ricardoruiz.co', 'https://www.ricardoruiz.co', 'http://localhost:', 'http://127.0.0.1:')
CIUDADES = ('bogota', 'medellin', 'cali', 'barranquilla', 'bucaramanga')
trabajos, candado = {}, threading.Lock()      # ciudad → {estado, resultado, inicio}


def analizar(ciudad, dias):
    try:
        subprocess.run(['/bin/bash', str(AQUI / 'monitor.sh'), '_encender'], check=True, timeout=90, capture_output=True)
        p = subprocess.run([PY, str(AQUI / 'leer.py'), '--analisis', ciudad, '--dias', str(dias)] + (['--subir'] if sube() else []),
                           cwd=RAIZ, capture_output=True, text=True, timeout=1800)
        if p.returncode != 0:
            raise RuntimeError((p.stderr or p.stdout or 'falló la lectura').strip().splitlines()[-1][:300])
        trabajos[ciudad] = {'estado': 'listo', 'resultado': json.loads(p.stdout.strip().splitlines()[-1])}
    except Exception as e:                    # noqa: BLE001
        trabajos[ciudad] = {'estado': 'error', 'error': str(e)[:300]}


def sube():
    """La misma llave que usa la corrida diaria: SUBIR_LECTURA=1 en monitor.sh."""
    try:
        return 'SUBIR_LECTURA=1' in (AQUI / 'monitor.sh').read_text()
    except OSError:
        return False


class Puente(BaseHTTPRequestHandler):
    def permitido(self):
        o = self.headers.get('Origin') or ''
        return o if any(o == x or (x.endswith(':') and o.startswith(x)) for x in ORIGENES) else None

    def responde(self, codigo, cuerpo=None):
        o = self.permitido()
        self.send_response(codigo)
        if o:
            self.send_header('Access-Control-Allow-Origin', o)
            self.send_header('Vary', 'Origin')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')
            self.send_header('Access-Control-Allow-Private-Network', 'true')
            self.send_header('Access-Control-Max-Age', '600')
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        datos = json.dumps(cuerpo or {}, ensure_ascii=False).encode()
        self.send_header('Content-Length', str(len(datos)))
        self.end_headers()
        self.wfile.write(datos)

    def do_OPTIONS(self):
        self.responde(204 if self.permitido() else 403)

    def do_GET(self):
        if not self.permitido():
            return self.responde(403, {'error': 'origen no permitido'})
        u = urlparse(self.path)
        if u.path == '/estado':
            return self.responde(200, {'ok': True, 'ocupado': next((c for c, t in trabajos.items() if t['estado'] == 'leyendo'), None)})
        if u.path == '/analisis':
            c = (parse_qs(u.query).get('ciudad') or [''])[0]
            t = trabajos.get(c)
            if not t:
                return self.responde(200, {'estado': 'nada'})
            return self.responde(200, {**t, 'segundos': int(time.time() - t['inicio']) if t.get('inicio') else None})
        self.responde(404, {'error': 'no existe'})

    def do_POST(self):
        if not self.permitido():
            return self.responde(403, {'error': 'origen no permitido'})
        if urlparse(self.path).path != '/analisis':
            return self.responde(404, {'error': 'no existe'})
        try:
            d = json.loads(self.rfile.read(min(int(self.headers.get('Content-Length') or 0), 2000)) or b'{}')
            ciudad, dias = str(d.get('ciudad')), int(d.get('dias') or 1)
        except (ValueError, TypeError):
            return self.responde(400, {'error': 'pedido mal formado'})
        if ciudad not in CIUDADES or dias not in (1, 2):
            return self.responde(400, {'error': 'ciudad o días no válidos'})
        with candado:
            ocupado = next((c for c, t in trabajos.items() if t['estado'] == 'leyendo'), None)
            if ocupado:
                return self.responde(200, {'estado': 'leyendo', 'ciudad': ocupado, 'ocupado': ocupado != ciudad})
            trabajos[ciudad] = {'estado': 'leyendo', 'inicio': time.time(), 'dias': dias}
        threading.Thread(target=analizar, args=(ciudad, dias), daemon=True).start()
        self.responde(200, {'estado': 'leyendo', 'ciudad': ciudad})

    def log_message(self, *a):               # sin bitácora por pedido: lo que importa queda en lectura.log
        pass


if __name__ == '__main__':
    try:
        ThreadingHTTPServer(('127.0.0.1', PUERTO), Puente).serve_forever()
    except OSError as e:
        sys.exit(f'El puente no pudo abrir el puerto {PUERTO}: {e}')
