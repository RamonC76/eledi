# Componentes de terceros

- **LaMa** (`android/app/src/main/assets/borrador.onnx`): modelo Big-LaMa de Samsung AI Center, licencia Apache 2.0 (`LICENCIA-APACHE-2.0.txt`). https://github.com/advimman/lama
  Modificado para Eledi: convertido a ONNX con entrada fija de 512×512, transformadas de Fourier expresadas como matrices, normalización fusionada en las convoluciones y pesos reducidos a int8 y float16.
- **ONNX Runtime** (Microsoft), licencia MIT. https://github.com/microsoft/onnxruntime
- **MediaPipe Tasks Vision** y el modelo de segmentación (Google), licencia Apache 2.0. https://github.com/google-ai-edge/mediapipe
- **Sora**, **Inter**, **Bebas Neue**, **Playfair Display**, **Pacifico** y **Courier Prime**, SIL Open Font License 1.1 (`fuentes/LICENCIAS.txt`).
