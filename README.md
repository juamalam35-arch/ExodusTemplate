# TEMPLATE EXODUS

Sandbox Psicológico Minimalista baseado em Behaviorismo Radical (Condicionamento Operante), Aprendizado Social e Dinâmica Emergente. Você atua como observador/experimentador moldando o comportamento de até 5 entidades geométricas em um mundo infinito através de reforços, punições e manipulação ambiental.

## Novidades desta versão

- **Tutorial inicial interativo** antes de iniciar, com resumo do funcionamento e botão **"Pular explicação"**.
- **Layout responsivo e mobile-first**:
  - Barra superior adaptativa com menu compacto em telas pequenas.
  - Inspetor Psicológico em **Bottom Sheet** expansível no celular (mantendo **＋ Reforçar** e **－ Punir** na zona do polegar).
  - Registro narrativo em gaveta dobrável no desktop e drawer no celular.
- **Gestos táteis nativos**: arrastar com 1 dedo para mover a câmera, pinça com 2 dedos para zoom, toque para selecionar seres e botões de zoom táteis (`+`, `−`, `◎`).

## Rodando o projeto

Não há build step — é HTML + JS vanilla + Tailwind via CDN.

- **Localmente:** abra `index.html` com uma extensão tipo *Live Server* ou rode `python3 -m http.server` na pasta e acesse `http://localhost:8000`.
- **GitHub Pages:** faça push deste repositório e ative o Pages apontando para a branch `main` (pasta raiz).

## Controles

- **Toque / Clique** em um ser → trava a câmera nele e abre o Inspetor Psicológico.
- **Arrastar (1 dedo ou mouse)** ou **WASD** → câmera livre.
- **Pinça (2 dedos) / Scroll / Botões ＋ e －** → zoom.
- **＋ Reforçar / － Punir** → aplica o estímulo na ação que o ser selecionado está executando agora.
- **+ Novo ser** → cria um novo ser (até 5 simultâneos), escolhendo nome e Missão de Vida.
- **Resetar** → apaga o save do `localStorage` e recomeça do zero.

## Estrutura

```
template-exodus/
├── index.html
├── README.md
└── js/
    ├── main.js       # Game Loop, Ciclo Dia/Noite, Câmera e Gestos Touch
    ├── storage.js    # localStorage: salvar, carregar, tutorial e reset
    ├── entity.js     # Classe Ser: status, missão, crenças, trauma por cor e pesos
    ├── behavior.js   # Motor Behaviorista (Reforço, Punição, Imitação, Utility AI)
    ├── steering.js   # Física 2D leve (Seek, Flee, Wander, Arrive)
    ├── world.js      # Comida, territórios/casas, ciclo dia/noite
    └── ui.js         # Inspetor responsivo, bottom sheet, tutorial e log
```
