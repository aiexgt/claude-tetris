---
name: clima
description: Consulta la temperatura y el estado del clima actual. Usa Mixco, Guatemala por defecto. Úsala cuando pregunten por el clima, el tiempo, la temperatura o si está lloviendo.
argument-hint: "[ciudad[, país]]"
---

# Clima

Ejecuta el script con la ciudad que pida el usuario. Sin ciudad, consulta Mixco, Guatemala.

```bash
python3 "${CLAUDE_SKILL_DIR}/clima.py"                       # Mixco, Guatemala
python3 "${CLAUDE_SKILL_DIR}/clima.py" "Antigua Guatemala"   # otra ciudad
python3 "${CLAUDE_SKILL_DIR}/clima.py" "Córdoba, España"     # ciudad y país
```

La ciudad solicitada es: $ARGUMENTS

Responde en español, en una sola línea, con los datos que imprime el script. Si el script falla, informa el error y no inventes datos.

Los datos vienen de Open-Meteo (sin API key) y se actualizan cada 15 minutos.
