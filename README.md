# Gabarito na Câmera

[Abra o app no GitHub Pages](https://leoportogtr86.github.io/gabarito-na-camera/).

Corretor de cartões-resposta de múltipla escolha. Lê os modelos A4 do próprio app, com **10 a 100 questões** e alternativas A–E. O modelo original de 20 questões continua disponível. Não reconhece cartões de outros sistemas ou respostas escritas.

## Usar

1. Escolha a quantidade, clique em **Aplicar**, baixe o cartão A4 correspondente e imprima em tamanho real. Não escreva sobre as marcas dos cantos. Preencha completamente a bolinha escolhida; evite X, ✓ e rasuras.
2. Informe o gabarito oficial. A nota vai de 0 a 10. Cada questão vale 10 dividido pela quantidade; anuladas pontuam para todos e não entram na contagem de acertos. Alterar a quantidade descarta a foto e reinicia o gabarito da sessão.
3. Fotografe a página inteira, quase de frente e sem sombras. Use **Tirar foto** ou **Escolher foto**.
4. Confira na imagem alinhada as marcas detectadas. Corrija todas as dúvidas antes de fechar a nota; o CSV sai apenas com o gabarito completo e sem pendências em questões válidas.

**Usar exemplo** carrega um cartão sintético no tamanho selecionado. O exemplo de 20 questões tem uma resposta branca, uma dupla e uma errada; revise a questão 9 para desbloquear a nota. A câmera e a foto real não são necessárias para experimentar.

## Arquitetura e execução

Site estático, com ES Modules sem bundler ou backend:

- `layout.mjs`: quantidade, versão, coordenadas e casos de demonstração. O modelo v2 codifica a quantidade nas marcas superiores para rejeitar fotos de outro tamanho.
- `sheet.mjs`: desenho comum para cartão A4 em PDF e imagem sintética.
- `omr-worker.js`: processamento OpenCV.js fora da thread da interface. Localiza marcadores, corrige perspectiva e mede pixels escuros no interior de cada bolinha.
- `scanner.mjs`: decodificação, limite de resolução, ciclo de vida do worker.
- `grade.mjs`: classificação, nota e CSV, sem dependência da interface.
- `view.mjs` e `app.mjs`: renderização e coordenação do fluxo.

```sh
node --test
python3 -m http.server 8000
```

Abra http://localhost:8000. A primeira leitura baixa [OpenCV.js 4.12.0](https://docs.opencv.org/4.12.0/d5/d10/tutorial_js_root.html) (Apache-2.0); a primeira geração de PDF usa [pdf-lib 1.17.1](https://github.com/Hopding/pdf-lib) (MIT). O app não envia fotos ou resultados a esses serviços e não usa login, analytics ou armazenamento persistente. O botão **Limpar foto** descarta a imagem e mantém apenas o gabarito durante a sessão. O CSV é baixado localmente.

Use como auxílio à correção, não como veredito automático. Antes de aplicar a uma turma, compare as primeiras leituras com correção manual. Iluminação ruim, impressões cortadas, bolinhas pouco preenchidas e rasuras podem produzir leituras incorretas.
