# Traço Sonoro

[**Abrir no GitHub Pages**](https://leoportogtr86.github.io/traco-sonoro/)

Instrumento web experimental que transforma desenhos feitos no ar em melodias de dois compassos. A posição horizontal escolhe o momento da nota; a vertical, sua altura. É uma interpretação musical do desenho, não um gerador de músicas completas.

## Como usar

1. Toque em **Experimentar uma demo**, ou desenhe no quadro com o dedo ou o mouse.
2. Para usar a câmera, toque em **Ativar câmera**, autorize o vídeo e deixe a mão bem iluminada. Junte polegar e indicador para iniciar o traço e afaste-os para terminar. O rastro aparece no quadro; toque em **Tocar** para escutar.
3. Ajuste BPM, escala e timbre. **Loop** repete a sequência. **Baixar MIDI** exporta notas e andamento; o timbre é escolhido na DAW.
4. No modo **Gestos**, um círculo fechado alterna o loop. Um zigue-zague troca o timbre. Esse modo não altera o desenho da melodia.

A câmera é opcional. O app não pede microfone, não grava nem envia as imagens e não exige conta. Ao ativar a câmera, o navegador baixa o runtime do MediaPipe e o modelo de detecção de mão a partir dos CDNs indicados no código. A detecção roda no aparelho. Em produção, câmera requer HTTPS e permissão; use Safari ou Chrome diretamente se seu navegador embutido não oferecer acesso à câmera.

## Desenvolvimento

```bash
python3 -m http.server 8000
npm test
```

Abra `http://localhost:8000`. Não é necessário instalar pacotes npm nem fazer build.

- `index.html` e `style.css`: interface responsiva, em português.
- `app.js`: Canvas, MediaPipe Hand Landmarker, áudio e interação.
- `music.mjs`: funções puras de quantização, gestos e exportação MIDI.
- `music.test.mjs`: testes com o runner nativo do Node.js.

A publicação é feita no GitHub Pages a partir da raiz da branch `main`.
