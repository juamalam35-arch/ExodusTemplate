# 🟩 TEMPLATE EXODUS

Sandbox Psicológico Minimalista baseado em Behaviorismo Radical (Condicionamento Operante), Aprendizado Social e Dinâmica Emergente. Você atua como observador/experimentador moldando o comportamento de até 5 entidades geométricas em um mundo branco infinito através de reforços, punições e manipulação ambiental.

## Rodando o projeto

Não há build step — é só HTML + JS vanilla + Tailwind via CDN.

- **Localmente:** abra `index.html` diretamente no navegador (recomendado usar uma extensão tipo *Live Server* para evitar restrições de `file://`), ou rode `python3 -m http.server` na pasta e acesse `http://localhost:8000`.
- **GitHub Pages:** faça push deste repositório e ative o Pages apontando para a branch `main` (pasta raiz). O `index.html` já está na raiz.

## Controles

- **Clique** em um ser → trava a câmera nele e abre o Inspetor Psicológico.
- **Arrastar** o mundo ou **WASD** → câmera livre.
- **Scroll** → zoom.
- **＋ Reforçar / － Punir** → aplica o estímulo na ação que o ser selecionado está executando agora.
- **+ Novo Ser** → cria um novo ser (até 5 simultâneos), escolhendo nome e Missão de Vida.
- **Resetar Mundo** → apaga o save do `localStorage` e recomeça do zero.

## Estrutura

```
template-exodus/
├── index.html
├── README.md
└── js/
    ├── main.js       # Game Loop, Ciclo Dia/Noite e Câmera
    ├── storage.js    # localStorage: salvar, carregar, resetar
    ├── entity.js     # Classe Ser: status, missão, crenças, trauma por cor e pesos
    ├── behavior.js   # Motor Behaviorista (Reforço, Punição, Imitação, Utility AI)
    ├── steering.js   # Física 2D leve (Seek, Flee, Wander, Arrive)
    ├── world.js      # Comida, territórios/casas, ciclo dia/noite
    └── ui.js         # Painel de status, pensamentos e log estilo RimWorld
```

## Notas de implementação

- A IA usa **Weighted Utility AI** com roleta viciada sobre 6 ações (`Comer`, `Atacar`, `Socializar`, `Construir`, `Roubar`, `Explorar`) — O(N), N=6.
- Distâncias são sempre comparadas ao quadrado (sem `Math.sqrt()`), já que o elenco é pequeno (≤5 seres, ≤22 comidas).
- O trauma por cor usa "baldes" de matiz de 30 em 30 graus (±30° como pede o GDD) para generalizar entre tons semelhantes.
- Autosave a cada 5s e imediatamente após Reforço/Punição.
