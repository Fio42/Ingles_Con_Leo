import sys as _sys; _sys.exit('Edge TTS retirado el 2 dic 2026 (decision de Leo): ya no se generan audios nuevos con Microsoft Edge. Usa el sistema central tools/audio (ver private/AUDIOS_PLAN.md).')  # BLOQUEO-EDGE
"""
generar_audios_examen_call_center.py
---------------------------------------
Genera UNICAMENTE los 6 audios del articulo "Examen de ingles para call center":
seis mini dialogos con dos voces (cliente y agente).

Usa dos voces distintas y naturales, alternando entre cliente y
agente, para que se note que son dos personas distintas:
   en-US-AndrewMultilingualNeural (hombre) -> lineas del cliente
   en-US-AvaMultilingualNeural    (mujer)  -> lineas del agente

NO toca ningun otro audio del sitio: este script solo le pide a
generar_audios.py que genere esta lista puntual, nada mas.

COMO USARLO:
1. Si ya usas generar_audios.py normalmente, ya tienes todo instalado.
   Si no, instala la libreria una sola vez:
       pip install -U edge-tts
2. Abre la Terminal / simbolo del sistema (CMD) en la carpeta "tools"
   de tu proyecto (la misma carpeta donde esta este archivo).
3. Ejecuta:
       python generar_audios_examen_call_center.py
4. Espera a que termine (6 audios, deberia tardar unos segundos).
5. Escucha los 6 para confirmar que se nota que son dos voces
   distintas, y listo: haz el commit y push de siempre.

Si algo falla a la mitad, puedes volver a correr este mismo comando
las veces que quieras: solo vuelve a generar estos 6 archivos, nunca
los demas.
"""

import os
import subprocess
import sys

ARCHIVOS_NUEVOS = [
    "audio/articulos/examen-call-center/escucha-01.mp3",
    "audio/articulos/examen-call-center/escucha-02.mp3",
    "audio/articulos/examen-call-center/escucha-03.mp3",
    "audio/articulos/examen-call-center/escucha-04.mp3",
    "audio/articulos/examen-call-center/escucha-05.mp3",
    "audio/articulos/examen-call-center/escucha-06.mp3",
]


def main():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    generar_audios_path = os.path.join(script_dir, "generar_audios.py")
    if not os.path.exists(generar_audios_path):
        print("No encuentro generar_audios.py en esta carpeta.")
        print("Este script debe estar en la misma carpeta 'tools' que generar_audios.py.")
        sys.exit(1)

    print(f"Generando {len(ARCHIVOS_NUEVOS)} audios nuevos (articulo de call center)...\n")
    resultado = subprocess.run([sys.executable, generar_audios_path] + ARCHIVOS_NUEVOS)
    sys.exit(resultado.returncode)


if __name__ == "__main__":
    main()
