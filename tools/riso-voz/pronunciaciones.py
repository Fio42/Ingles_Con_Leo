# Tabla de correcciones de pronunciación para la voz de Riso (Kokoro, inglés de EE. UU.).
# El generador de sonidos (eSpeak) no sabe qué significado queremos: aquí se decide según el significado en español.
# Fonemas en el formato de Kokoro. Revisado el 2 dic 2026. Para agregar una corrección: una línea nueva aquí.

# 1) Palabra sola, según su significado en el diccionario de Riso (clave en español sin tildes).
POR_SIGNIFICADO = {
    ('close', 'cerrar'): 'klˈoʊz',              # verbo (cerca/cercano = klˈoʊs, el valor por defecto)
    ('live', 'vivir'): 'lˈɪv',                  # verbo (en vivo = lˈaɪv, el valor por defecto)
    ('use', 'usar'): 'jˈuːz',                   # verbo (el uso = jˈuːs)
    ('tear', 'rasgar'): 'tˈɛɹ',                 # verbo (lágrima = tˈɪɹ, el valor por defecto)
    ('present', 'presentar'): 'pɹᵻzˈɛnt',       # verbo (regalo = pɹˈɛzənt)
    ('record', 'grabar'): 'ɹᵻkˈɔːɹd',           # verbo (el récord = ɹˈɛkɚd)
    ('resume', 'hoja de vida'): 'ɹˈɛzəmˌeɪ',    # résumé (reanudar = ɹᵻzˈuːm)
    ('graduate', 'graduarse'): 'ɡɹˈædʒuːˌeɪt',  # verbo (el graduado = ɡɹˈædʒuːət)
    ('increase', 'aumentar'): 'ɪnkɹˈiːs',       # verbo (el aumento = ˈɪŋkɹiːs)
    ('separate', 'separar'): 'sˈɛpɚɹˌeɪt',      # verbo (separado = sˈɛpɹət)
    ('resume', 'curriculum'): 'ɹˈɛzəmˌeɪ',      # résumé
}

# 0) Textos exactos (verbos irregulares y casos especiales).
EXACTO = {
    'read, read, read': 'ɹˈiːd, ɹˈɛd, ɹˈɛd',   # el pasado y el participio de read se dicen /rɛd/
}

# 2) Dentro de una frase: (expresión regular sobre el texto en inglés, fonema que da eSpeak, fonema correcto).
#    Solo se aplica si la frase coincide con la expresión.
import re
_PASADO = r"\b(yesterday|last (night|week|month|year|time)|ago|this morning|when i was|in 19\d\d|in 20\d\d)\b"
_NO_PASADO = r"\b(did|didn't|do|does|don't|doesn't|to|will|won't|can|can't|'ll|should|must|could|would)\s+(\w+\s+)?read\b"
_PASIVA_USED = r"\b(is|are|was|were|be|been|being|can be)\s+used\s+to\s+(make|cut|clean|open|measure|describe|store|keep|hold|cook|treat|pay|build|create|find|show|help|carry|fix|teach|test|send|check|protect|wash|heat|cool|light|mark|write|draw|play)\b"
EN_FRASE = [
    # «read» en pasado (/rɛd/) cuando la frase habla del pasado y no va después de did/to/will...
    (lambda t: re.search(_PASADO, t, re.I) and not re.search(_NO_PASADO, t, re.I), 'ɹˈiːd', 'ɹˈɛd'),
    # «close» como verbo: close the door, close your eyes...
    (lambda t: re.search(r"\bclose (the|your|my|his|her|our|their|it|this|that|a|an)\b", t, re.I), 'klˈoʊs', 'klˈoʊz'),
    # «use» como verbo después de sujeto, modal o «to»
    (lambda t: re.search(r"\b(i|you|we|they|to|can|can't|will|should|must|don't|do|please)\s+use\b", t, re.I), 'jˈuːs', 'jˈuːz'),
    # «Excuse me» es verbo (/ɪkˈskjuːz/); eSpeak lo lee como el sustantivo «una excusa» (19 dic 2026)
    (lambda t: re.search(r"\bexcuse me\b", t, re.I), 'ɛkskjˈuːs', 'ɪkskjˈuːz'),
    # «used to» y «use to» (solía, estar acostumbrado) se dicen /ˈjuːstə/, con s; eSpeak lee /juːzd tə/ como «usado para» (21 dic 2026).
    # No se aplica a la pasiva «is used to + verbo» (se usa para), que sí lleva z.
    (lambda t: re.search(r"\bused? to\b", t, re.I) and not re.search(_PASIVA_USED, t, re.I), 'jˈuːzd tə', 'jˈuːs tə'),
    (lambda t: re.search(r"\bused? to\b", t, re.I) and not re.search(_PASIVA_USED, t, re.I), 'jˈuːz tə', 'jˈuːs tə'),
]

def corregir(texto_en, fonemas, significado=None):
    """Aplica la tabla. significado: clave en español (sin tildes) cuando es una palabra suelta del diccionario."""
    import unicodedata
    t = ''.join(c for c in unicodedata.normalize('NFD', texto_en.strip().lower()) if unicodedata.category(c) != 'Mn')
    if t in EXACTO:
        return EXACTO[t], True
    if significado is not None and (t, significado) in POR_SIGNIFICADO:
        return POR_SIGNIFICADO[(t, significado)], True
    cambiado = False
    for cond, mal, bien in EN_FRASE:
        if mal in fonemas and cond(texto_en):
            fonemas = fonemas.replace(mal, bien); cambiado = True
    return fonemas, cambiado
