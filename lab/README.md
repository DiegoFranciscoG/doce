# Laboratorio

Lo que se usó para armar los modelos, medir y dibujar. Nada de esto viaja con la app, salvo el resultado.

| Carpeta | Qué hace |
|---|---|
| `models/` | Descarga los pesos públicos de RF-DETR, los exporta a ONNX a 384 píxeles y los pasa a 8 bits |
| `soccernet/` | Trae las jugadas de SoccerNet-MVFoul a una carpeta temporal, solo para medir |
| `render/` | Modela el futbolín con campos de distancia y lo dibuja con Mitsuba 3 |

## Los modelos

```bash
python3.13 -m venv .venv && . .venv/bin/activate
pip install -r lab/models/requirements.txt --extra-index-url https://download.pytorch.org/whl/cpu
npm run models          # deja models/detector.onnx y models/pose.onnx, unos 98 MB en total
```

Tarda cerca de un minuto después de la descarga. Los archivos no se guardan en el repositorio.

Por qué 384 píxeles y no los 576 originales en el modelo de posturas: es 2,3 veces más rápido, las
articulaciones se mueven en mediana un 0,8 % de la altura del jugador y dejó de ver a 5 de 45 personas
en los cuadros de prueba.

## Medir

```bash
SAMPLES="ruta/a/las/jugadas" node packages/vision/scripts/measure.ts
```

La carpeta sigue el formato de SoccerNet-MVFoul: `action_N/clip_N.mp4` y `annotations.json`. Hay cinco
jugadas de muestra en el [repositorio público](https://github.com/SoccerNet/sn-mvfoul/tree/main/VARS%20interface/dataset).
Los resultados están en [docs/precision.md](../docs/precision.md).

## El futbolín

```bash
pip install mitsuba trimesh scikit-image numpy pillow
cd lab/render && python figure.py && python hero.py
```
