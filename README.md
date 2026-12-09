# Traço Sonoro

[**Abrir no GitHub Pages**](https://leoportogtr86.github.io/traco-sonoro/)

Instrumento web que transforma gestos em música em tempo real. No modo **Som ao vivo**, você ouve enquanto move a mão: suba para notas mais agudas e vá para a direita para abrir um pouco o brilho do som. Ao soltar, a nota para e o rastro some. O app descarta os pontos do desenho e guarda só as notas quantizadas, em memória, até você limpar ou recarregar a página. Na sequência, a posição horizontal define o tempo da nota e a vertical define sua altura.

## Como usar

1. Toque em **Ouvir exemplo**, ou desenhe no quadro com o dedo ou o mouse. Se o navegador não tocar no primeiro traço, toque em **Ativar som** para liberar o áudio.
2. Para usar a câmera, toque em **Usar câmera**, autorize o vídeo e deixe a mão bem iluminada. Junte polegar e indicador para iniciar o traço e afaste-os para terminar. Você ouve na hora, sem apertar Reproduzir. O rastro desaparece ao soltar; toque em **Tocar** para repetir as notas encaixadas no BPM.
3. Em **Ajustes e exportação**, combine qualquer uma das 12 notas base (tonalidades) com 15 escalas: maior, menores natural, harmônica e melódica ascendente, pentatônicas maior e menor, blues maior e menor, modos dórico, frígio, lídio, mixolídio e lócrio, tons inteiros e cromática. Experimente **Mi + Blues menor**. A escolha vale para as próximas notas e para o exemplo; as notas já tocadas mantêm a altura na reprodução e no MIDI. Lá + Pentatônica menor continua sendo o padrão. Você também pode ajustar BPM e timbre. **Repetir** mantém a sequência em loop. Abra **Ajustes e exportação** para encontrar os controles de som, os gestos de comando e o botão **Baixar MIDI**, que exporta notas e andamento; o timbre é escolhido na DAW.
4. No modo **Gestos**, um círculo fechado alterna o loop. Um zigue-zague troca o timbre. Esse modo não altera as notas da melodia.

A câmera é opcional. O app não pede microfone, não grava nem envia as imagens e não exige conta. Ao ativar a câmera, o navegador baixa o runtime do MediaPipe e o modelo de detecção de mão a partir dos CDNs indicados no código. A detecção roda no aparelho. Em produção, câmera requer HTTPS e permissão; use Safari ou Chrome diretamente se seu navegador embutido não oferecer acesso à câmera.

## Se não ouvir som

Clique em **Testar som**. O app toca uma nota curta e mede o sinal gerado antes de ele chegar ao sistema. Se houver sinal no app mas você não ouvir a nota, verifique se a aba está silenciada e se o navegador usa a saída correta no Mixer de volume. Se o navegador não liberar o áudio, abra o site em uma aba normal e clique de novo. No celular, pode ser necessário tocar primeiro em **Ativar som** antes de arrastar no quadro.

## Desenvolvimento

```bash
python3 -m http.server 8000
npm test
```

Abra `http://localhost:8000`. Não é necessário instalar pacotes npm nem fazer build.

## Por onde começar a ler

Abra [`src/app.mjs`](src/app.mjs) primeiro. Ele conecta as entradas à edição, ao áudio e à tela, sem implementar a câmera, a síntese ou a exportação.

| Quero entender | Arquivo |
| --- | --- |
| Como toque, mouse e câmera viram traços | [`pointer-input.mjs`](src/pointer-input.mjs), [`camera.mjs`](src/camera.mjs) e [`editor.mjs`](src/editor.mjs) |
| Como o app detecta uma pinça ou reconhece comandos | [`hand-pose.mjs`](src/hand-pose.mjs) (pinça), [`gestures.mjs`](src/gestures.mjs) (círculo e zigue-zague) |
| Como o desenho vira notas de uma escala | [`music.mjs`](src/music.mjs) |
| Como os sons são gerados e repetidos | [`audio-engine.mjs`](src/audio-engine.mjs), [`live-audio.mjs`](src/live-audio.mjs) e [`player.mjs`](src/player.mjs) |
| Como a tela é atualizada | [`ui.mjs`](src/ui.mjs) (controles) e [`canvas-renderer.mjs`](src/canvas-renderer.mjs) (quadro) |
| Como o MIDI é montado e baixado | [`midi.mjs`](src/midi.mjs) e [`midi-download.mjs`](src/midi-download.mjs) |

O fluxo principal é: **toque, mouse ou pinça → pontos no editor → notas da escala → som ao vivo, reprodução ou MIDI**. Os cálculos de escala, gestos e MIDI não dependem da página e podem ser testados no Node.js. Os testes ficam em [`tests/`](tests/).

A publicação é feita no GitHub Pages a partir da raiz da branch `main`.
