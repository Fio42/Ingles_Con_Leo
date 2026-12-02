# Controles de calidad automáticos para cualquier audio de Inglés con Leo (2 dic 2026).
# Devuelve: estado 'ok' (pasa solo), 'revisar' (necesita oído humano) o 'falla' (hay que regenerarlo), con los motivos.
# Lo que se puede medir con números se mide aquí; lo ambiguo (pronunciaciones dudosas, números, siglas) va a revisión humana.
import re, subprocess, shutil
import numpy as np

HETERONIMOS = {'read', 'live', 'lead', 'close', 'tear', 'wind', 'record', 'present', 'use', 'object', 'bow', 'row', 'desert',
               'minute', 'wound', 'produce', 'project', 'subject', 'content', 'permit', 'increase', 'decrease', 'refuse',
               'resume', 'separate', 'graduate', 'estimate', 'excuse', 'contract', 'conduct', 'progress', 'rebel', 'abuse', 'house'}

def decodificar(ruta, sr=16000):
    """Devuelve (muestras float32 mono, sr) o lanza error. Usa ffmpeg si existe."""
    if not shutil.which('ffmpeg'):
        import soundfile as sf
        s, r = sf.read(ruta, dtype='float32'); s = s.mean(axis=1) if s.ndim > 1 else s; return s, r
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', ruta, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True)
    if p.returncode != 0 or p.stderr.strip(): raise ValueError('archivo dañado: ' + p.stderr.decode(errors='ignore')[:120])
    return np.frombuffer(p.stdout, dtype=np.float32), sr

def _silencios(s, sr, umbral_db=-40, minimo=0.25):
    marco = int(sr * 0.02); n = len(s) // marco
    if n == 0: return [], 0, 0
    rms = np.sqrt(np.mean(s[: n * marco].reshape(n, marco) ** 2, axis=1) + 1e-12)
    voz = 20 * np.log10(rms) > umbral_db
    if not voz.any(): return [], n * 0.02, 0
    ini = np.argmax(voz) * 0.02; fin = (n - np.argmax(voz[::-1])) * 0.02
    huecos, corrida = [], 0
    for i in range(np.argmax(voz), n - np.argmax(voz[::-1])):
        if not voz[i]: corrida += 1
        else:
            if corrida * 0.02 >= minimo: huecos.append(round(corrida * 0.02, 2))
            corrida = 0
    return huecos, ini, n * 0.02 - fin

def revisar_texto(texto, significado=None, corregido=False):
    motivos = []
    palabras = re.findall(r"[A-Za-z']+", texto)
    if not corregido and not significado:
        dudosas = [w for w in palabras if w.lower() in HETERONIMOS]
        if dudosas: motivos.append('palabra con dos pronunciaciones: ' + ', '.join(sorted(set(dudosas))))
    if re.search(r'\d', texto): motivos.append('tiene números')
    if re.search(r'[$%&@#/]|\b(e\.g|i\.e|vs|etc|Dr|St|Jr)\.', texto): motivos.append('tiene símbolos o abreviaturas')
    if re.search(r'\b[A-Z]{2,}\b', texto) and not re.fullmatch(r"(I|OK)", texto.strip()): motivos.append('tiene siglas')
    if len(palabras) > 60: motivos.append('frase muy larga')
    return motivos

def revisar_audio(ruta, texto, significado=None, corregido=False):
    """Controles de audio + de texto. Devuelve dict(estado, motivos, segundos)."""
    try: s, sr = decodificar(ruta)
    except Exception as e: return {'estado': 'falla', 'motivos': [str(e)], 'segundos': 0}
    dur = len(s) / sr; motivos_falla, motivos_rev = [], []
    letras = len(re.sub(r'[^A-Za-z0-9]', '', texto)) or 1
    esperado = letras / 13.0                                    # ~13 letras por segundo en voz natural
    pico = float(np.max(np.abs(s))) if len(s) else 0
    if pico >= 0.999 and np.mean(np.abs(s) >= 0.999) > 0.001: motivos_falla.append('satura (recorte)')
    rms = 20 * np.log10(np.sqrt(np.mean(s ** 2)) + 1e-12)
    if rms < -32: motivos_rev.append(f'volumen bajo ({rms:.0f} dBFS)')
    if rms > -10: motivos_rev.append(f'volumen alto ({rms:.0f} dBFS)')
    huecos, ini, fin = _silencios(s, sr)
    voz = max(dur - ini - fin, 0)                               # duración de la voz, sin silencios de los bordes
    if voz < 0.2 or voz < esperado * 0.35: motivos_falla.append(f'demasiado corto ({voz:.1f} s de voz)')
    if voz > esperado * 2.6 + 1.2: motivos_falla.append(f'demasiado largo ({voz:.1f} s de voz): posible relleno o repetición')
    if ini > 0.6: motivos_rev.append(f'silencio al inicio ({ini:.1f} s)')
    if fin > 1.6: motivos_rev.append(f'silencio al final ({fin:.1f} s)')
    if any(h > 1.2 for h in huecos): motivos_rev.append('pausa interna larga')
    motivos_rev += revisar_texto(texto, significado, corregido)
    estado = 'falla' if motivos_falla else ('revisar' if motivos_rev else 'ok')
    return {'estado': estado, 'motivos': motivos_falla + motivos_rev, 'segundos': round(dur, 2)}
