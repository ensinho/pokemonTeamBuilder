# Plano — Diantha e a Mega do dia, a batalha mais fluida e a Batalha Dupla

> **Status: plano, 2026-12-19.** Nada foi construído ainda. As decisões abertas
> estão no §8 e esperam o Enzo antes de qualquer código.
> O sistema atual está em [`daily_challenge.md`](../modules/daily_challenge.md)
> e [`friend_battles.md`](../modules/friend_battles.md).
> Os números "medidos" vêm do `@pkmn/sim` 0.10.11 em `node_modules`, rodado em
> 2026-12-19. Os números "a medir" ainda não existem: a F0 mede.
> Pedido do Enzo: um novo campeão com o **6º Pokémon sendo uma Mega aleatória**
> ("difícil e bem desafiador, mas não tanto"). Uma UX de batalha **fluida,
> limpa e viciante**. E **batalha dupla**, entre amigos e contra os campeões,
> com uma jornada curta.

---

## 0. Começando pelo fim: o dia do treinador, pronto

Este plano trabalha de trás para frente. Primeiro vem a cena final; cada seção
depois dela é um degrau até essa cena.

> **08:00.** Chega a notificação do dia: *"Hoje a Diantha traz **Mega Ampharos**."*
> Na Home, o card do Campeão mostra três placas: Cynthia ✓, Blue e Diantha.
> A silhueta da Mega do dia brilha ao lado da pedra.
>
> **08:01.** O treinador toca em **Montar contra-time**. O Builder abre já
> mostrando as fraquezas de Ampharos-Mega, com o motor de cobertura que já
> existe. Ele salva um time.
>
> **08:04.** Na sala, ele anda até a Diantha. *Simples* já vem marcado, então
> é só tocar em **LUTAR**. Cada golpe é **uma batida**: nome, dano e eficácia
> juntos. Segurar a tela acelera a batalha.
>
> **08:09.** Entra o 6º Pokémon. A Diantha ergue a Pedra-Chave e acontece o
> momento Mega. Ele perde e a tela diz: *"Faltaram 12% de HP na Mega
> Ampharos."* **Revanche** é um toque só. Ele vence no treino. Amanhã volta
> para o oficial.
>
> **21:00.** Um amigo o desafia, e a folha do desafio tem uma linha nova:
> **Formato: Simples | Dupla**. Em dupla, o turno é rápido. Ele escolhe o golpe
> do ①. Os alvos possíveis brilham no próprio campo, com ×2 ou ×½. Ele escolhe
> o golpe do ②. Pronto.
>
> **Domingo.** No meio da sala aparece um tablado: **Dupla de Campeões —
> Cynthia & Diantha**.

Três frentes levam até essa cena: **A** (o novo campeão), **B** (a UX) e
**C** (as duplas). A ordem das entregas está no §5.

---

## 1. O esquema atual, em uma página

**Analogia.** A batalha funciona como **xadrez por correspondência**. O servidor
guarda só a semente e a lista de jogadas (`secret/state`). Cada pedido monta o
tabuleiro do zero e aplica a jogada nova: ~64 ms para 42 turnos. Por isso uma
regra nova nunca muda uma partida antiga, porque o formato viaja junto com a
partida.

| Peça | Onde | O que importa para este plano |
|---|---|---|
| Campeão como **dado** | `challenge/constants.js` `CHAMPIONS`, `pool.js` `POOLS`, `ai/personality/*.js` | Premissa A5: "outro campeão é dado, não código". A Blue entrou assim em 2026-11-05. |
| Time do dia | `challenge/rotation.js` | Formato fixo: **1 ás + 3 frequentes + 1 ocasional + 1 coringa**. O ás fecha o time (slot 6). Os núcleos saem em ciclos embaralhados, sem repetir em 7 dias. O coringa é sorteado pelo gerador de random battles. |
| Formato | `FORMAT` = `gen9anythinggoes@@@!Team Preview,…,Multi Mega Mod` | A Mega já funciona dos dois lados. A IA mega-evolui sempre que pode (`ai/options.js`). |
| IA | `ai/index.js` `decide` | É só para simples: `me = sides[1].active[0]`, `foe = sides[0].active[0]`. Tem perfis por dia da semana. O modelo M1 foi treinado em batalhas simples. |
| PvP | `api/battle-turn.js`, `_lib/pvpState.js` | `PVP_FORMAT` é simples. Pelas regras, o `mode` do documento da batalha só aceita `standard` ou `random`. |
| Cliente | `utils/battleState.js`, `battleTimeline.js`, `ds/DsBattleScene.jsx`, `hooks/useBattleCommands.js` | Guarda **um** `active` por lado. O `parseIdent` descarta a letra da posição (`p1a` vira `p1`). |
| Orçamentos | — | 9 de 12 funções. CSS da rota com 13,53 KB gz. A Home lê 3 documentos por campeão. |

### Onde a dupla quebra hoje

Lista tirada por grep de `active[0]` e de `sides[x].active`:
- **Servidor (IA):** `ai/index.js`, `options.js`, `observe.js`, `lookahead.js`,
  `features.js`, `view.js`.
- **Cliente:** `battleState.js` (um `active` por lado), `battleProtocol.js`
  (`readMyRequest` lê `active?.[0]`), `challengeSheet.js` (`active?.[0]`) e as
  idents de `battleTimeline.js`.
- **A verificar na F3:** se as regex de `pvpView.asViewer` já cobrem `p2b:`.

O motor do servidor (replay, `owes`, transações) **já é agnóstico**: o simulador
pede escolhas por lado, e dentro de cada lado vêm os slots.

---

## 2. Frente A: Diantha e a Mega do dia

### A1. Por que a Diantha

Kalos é o berço da Mega Evolução. Segundo a Bulbapedia, a Diantha **sempre manda
Gardevoir por último e mega-evolui na primeira chance**. Ou seja, "a Mega no 6º
slot" é o próprio cânone dela, não uma regra inventada. Alternativas no §8.

### A2. O time, com a mesma lógica

| Papel | Pokémon | Fonte |
|---|---|---|
| Frequentes (5) | **Hawlucha** (líder, `leadWeight` 3), Tyrantrum, Aurorus, Gourgeist (tamanho médio), Goodra | XY. Bulbapedia confirma Hawlucha como líder e o Gourgeist médio. Tyrantrum e Aurorus vêm de guia de terceiros. **Goodra falta confirmar** no Dittobase (`dittobase.com/x-y/gym-leaders-elite-four/diantha`). |
| Ocasional (1 de 4) | Sem fonte canônica, então fica `source: 'design'` | O Enzo escolhe (§8). Sugestão de Kalos: Sylveon, Aegislash, Florges, Noivern. |
| Coringa | Como hoje (`wildcardFor`) | — |
| **6º: a Mega do dia** | Sorteada (A3) | Substitui o "ás". O tier passa a ser `mega`. |

5 frequentes × 4 ocasionais dão **C(5,3)×4 = 40 núcleos**, o mesmo ciclo da
Cynthia e do Blue. A regra de "não repetir em 7 dias" vem de graça.

### A3. A regra da Mega do dia

É uma função pura, testada: `megaFor(dayKey, championId)`, em
`api/_lib/challenge/megaPool.js` [NEW].

**Faixa justa**, calculada dos dados do simulador (medido):
- `isMega`, com `requiredItem`. Isso tira a Rayquaza, que precisa de Dragon Ascent.
- BST ≤ 640.
- Sem as tags Restricted / Mythical / Sub-Legendary.
- `natDexTier` fora de Uber / AG / CAP.

**Resultado: 64 das 89 Megas.** Ficam de fora 25: Mewtwo X/Y, Rayquaza,
Kangaskhan, Gengar, Blaziken, Lucario, Salamence, Metagross, Alakazam, Blastoise,
Garchomp, Tyranitar, Dragonite, Latias, Latios, Diancie, Heatran, Darkrai,
Magearna, Zeraora, Zygarde, Baxcalibur, Floette, Crucibelle.

**"Difícil, mas não tanto": um teto por dia.** É a mesma escada de dificuldade
que a IA já usa:

| Dias | Perfil | Teto de BST | Megas possíveis (medido) |
|---|---|---|---|
| Seg/Ter | dp | ≤ 590 | 31 |
| Qua/Qui | platinum | ≤ 610 | 43 |
| Sex/Sáb | rematch | ≤ 630 | 59 |
| Dom | world | ≤ 640, **ou a assinatura: Mega Gardevoir** (§8) | 64 |

Ajustes manuais na faixa:
- **Mawile (Huge Power) e Medicham (Pure Power)** têm BST baixo, mas batem como
  Ubers. Vão para uma lista `minTier: 'rematch'`.
- A lista fica num array revisável, com um comentário por exclusão, como o
  `BLUE_POOL`.

Outras regras:
- **Sem espécie repetida:** a base da Mega não pode ser igual às outras cinco nem
  ao coringa. O coringa passa a ser sorteado **depois** da Mega, e `typesFit`
  conta também os tipos dela.
- **Sem repetir em 7 dias:** ciclos embaralhados, a mesma técnica de `cycleOrder`.
- **Revelada no dia** (recomendação, §8): `day.mega = {species, dexNum, types, stone}`
  no documento público. O coringa continua escondido. É a Mega que dá o motivo de
  voltar e de montar um contra-time (B5).

**Sets das Megas.**
- `scripts/build-mega-sets.mjs` [NEW] gera `api/_lib/challenge/megaSets.js` [NEW].
  Fica só no servidor, como o `pool.js`.
- Os golpes e a habilidade vêm do set de random battle da espécie base (gen9, ou
  gen7 para as Megas antigas: o gerador `gen7randombattle` roda, medido). A pedra
  é posta no lugar do item. O campo fica `source: 'randbats+stone'`.
- dp/platinum usam o `EVEN_SPREAD`. rematch/world usam o spread competitivo.
- **Teste com o simulador de verdade** (como `gimmicks.test.js`): cada set carrega
  e mega-evolui no turno 1.

### A4. IA: uma armadilha real e o resto como dado

**A armadilha.** O ás é reconhecido por `species.name`. Depois da Mega, o nome
vira `Gardevoir-Mega` e deixa de ser igual a `Gardevoir`. O próprio `pool.js` já
avisa disso no Charizard do Blue: *"No Mega Stone: the AI keeps its ace by
species name, and a Mega renames it."*

Sem correção, depois de evoluir a IA pode **trocar a própria Mega** e a regra
"o ás vem por último" quebra.

**A correção:** um `isAce(mon, personality)` pela espécie base, usado nos 5
pontos: `replacement.js` ×2, `evaluators/status.js`, `evaluators/switch.js` ×3 e
`view.js`. De quebra, isso libera o Charizard Mega do Blue no futuro.

O resto:
- **`personality/diantha.js` [NEW]:** o `aceSpecies` é a base da Mega do dia,
  passado a `decide` como já é feito com os iniciais do Blue.
- **Mega na primeira chance:** já acontece (`options.js`).
- **Fala da Mega:** uma chave nova, `challenge.diantha.mega`, disparada na linha
  `-mega` do campeão (`dialogue.js`).
- **Calibração.** Rodar `npm run ai:arena -- --champion diantha`, 80 jogos por
  perfil, contra o robô guloso. Alvo: a faixa da Cynthia **+~5 pontos**:

  | Perfil | Alvo |
  |---|---|
  | dp | 45–58% |
  | platinum | 55–68% |
  | rematch | 63–76% |
  | world | 72–85% |

  Contra o robô aleatório, ≥ 95%. **Se passar do alvo, baixa-se primeiro o teto
  de BST do dia, não o cérebro.** A alavanca do "não tanto" é a Mega.

### A5. Cliente, sala e dados

- **Registro:**
  - O `CHAMPIONS` do servidor e o `challengeChampions.js` do cliente ganham
    `diantha`.
  - Os textos ficam em `challenge.diantha.*` e
    `challenge.champions.diantha.difficulty.*`, em `en.js` **e** `pt.js`
    (o guard test cobra).
  - Há **25 arquivos** que listam campeões (grep de `CHAMPION_IDS|'blue'`) e
    todos são revisados: Home, Jogos, Wrapped, card do fórum, inbox, recap
    semanal…
- **Sala:**
  - Uma 3ª placa no fundo, no centro da sala, com a letra `D` em
    `arenaMap.CHAMPION_ROOM`. O caminho BFS e a dica da porta continuam iguais.
  - A placa da Diantha mostra a silhueta da Mega do dia com a pedra.
  - O dossiê do Pokétch mostra **MEGA** em vez de "???".
- **Arte:**
  - O sprite de mapa (overworld) é fornecido pelo Enzo, como os da Cynthia e
    do Blue.
  - O sprite de batalha da Diantha **não está** em `trainer-sprites.json` hoje.
    Falta confirmar se o Showdown tem um.
- **Momento Mega do campeão:** reaproveita o flare `mega`, mais um brilho de
  Pedra-Chave no sprite dela e a fala. Fica dentro do orçamento de CSS.
- **Home:**
  - `ChampionDay` passa a contar 0/3.
  - `useChallengeSummary` lê **3 documentos por campeão**, então são +3 `getDoc`
    na Home. Mede-se na F0. Se apertar o orçamento, criar um documento público
    agregado, `challengeDays/{day}_all`, escrito no `ensureDay`.
- **Dados:**
  - `challengeDays/{day}_diantha`, `challengeRanks/{day}_diantha` e
    `challengeStats/{uid}.champions.diantha`.
  - **Nenhuma coleção nova** e **nenhuma mudança de regra**: a privacidade, a
    exclusão de conta e o `firestore.rules` ficam como estão.
- **Patch notes** com o card de doação (regra fixa) e busca por "diantha".

---

## 3. Frente B: UX fluida, limpa e que dá vontade de voltar

**O princípio.** Um jogo de batalha "vicia" do jeito saudável quando o jogador
fica em **flow**: o desafio está perto da habilidade, a resposta é imediata, o
objetivo é claro e ele sente que está **ficando melhor**, que é o pilar Mastery
de `/drive-motivation`. Não usamos recompensa do tipo "se fizer X, ganha Y".

**Analogia.** Um bom turno é como um saque de tênis: você bate, ouve o som e vê
a bola. Ninguém espera o juiz anunciar.

As regras vêm de `/ux` (≤ 100 ms no toque, menos toques, espera honesta), de
`/affectui-m3-taste` (um primário por tela, molas espaciais e de efeito), de
`creative_direction.md` (os dispositivos da franquia como linguagem) e de
`/design-system` (grade e tokens).

### B0. Medir antes de mexer (F0)

Instrumentação com `track()` (só com consentimento) e `performance.mark`:

| Métrica | Por quê |
|---|---|
| Toque → primeira batida (p50/p95), quebrado em replay / IA / transação (`Server-Timing` no `choose`) | Saber onde está a espera, em vez de chutar. |
| Segundos de playback por turno | É o ritmo. |
| Toques por turno, e para iniciar uma batalha a partir da Home | É a contagem de Hick e Fitts. |
| % que abandona antes do turno 5 | Mostra fricção no começo. |
| % de revanche depois de uma derrota, e tempo até a próxima batalha | Mostra se o fim puxa o próximo. |

**Meta: −30% em cada uma, contra a linha de base da F0.** Ainda não há números
absolutos.

### B1. Ritmo: uma batida por ação

Hoje um golpe com dano e "super eficaz" toca três eventos:
`move` 750 + `hp` 650 + `effect` 750 ms, ×1,1, ≈ **2,6 s**.

A proposta é fundir os três numa **batida** de ~1,3 s. O texto vira *"Garchomp
usou Terremoto! É super eficaz!"* enquanto a barra desce. É uma mudança pura em
`battleTimeline.js` (testado), com crítico e eficácia na mesma linha.

**Segurar para acelerar:** com o dedo no campo, a batalha roda a 3×. Ao soltar,
volta ao normal. O toque simples continua pulando a linha, como hoje. Com
movimento reduzido, nada disso desliga a informação.

### B2. Resposta no toque

Parte disso já existe (o `pending`). O que falta:
- **≤ 100 ms:** os comandos recolhem, o mascote vai para `pensando` e a mensagem
  mostra *"Você escolheu Terremoto…"*.
- **Depois de 400 ms** (limite de Doherty): uma linha fina de progresso. Nunca um
  spinner para menos de 1 s.
- O servidor passa a ser medido (B0) antes de qualquer otimização.

### B3. Decidir melhor, sem piloto automático (opcional, §8)

Os chips de eficácia já existem. A ideia é somar uma **dica de KO** por golpe:
"derruba", "2 golpes", "3+".
- Ela é calculada no servidor a partir **do que o jogador já viu**, com a névoa
  do lado p1. É o espelho do invariante I5 da IA.
- Serve à maestria, mas tira um pouco de desafio. Por isso fica para o Enzo
  decidir: ligada sempre, ou só em DP/Platinum.

### B4. O fim puxa o próximo (pico e fim)

- **Derrota:**
  - O primário é **Revanche**: treino com o mesmo time, um toque.
  - Uma linha honesta de "quase", tirada do log: *"Faltaram 12% de HP na Mega
    Ampharos."*
- **Vitória:** **Próximo campeão**, que já existe como dica.
- **Liga do dia:** com 3 campeões e a dupla, uma faixa de bolinhas ●●○○ no
  resultado e na sala. Fechar tudo é um momento vivo (`livingMoments`). O ouro
  fica só para o que foi conquistado.

### B5. A Mega do dia como gancho diário

O ciclo é gatilho → ação → recompensa variável → investimento:
- **Gatilho:** o push `dailyChallenge`, que já roda no cron diário, passa a dizer
  o nome da Mega.
- **Recompensa variável:** qual Mega sai hoje? O card da Home mostra a silhueta e
  depois o nome.
- **Investimento:** **Montar contra-time** leva para
  `/builder?counter=Ampharos-Mega`. O Builder mostra os tipos que respondem a ela,
  com o `teamAnalysis` que já existe. Depois, `challengeLink()` abre o quadro
  "seu time". Isso puxa o jogador do jogo diário para o produto principal.

### B6. Maestria visível

- **Selos por batalha**, decididos por uma função pura sobre o log e escritos pelo
  servidor no resultado da run: *Sem desmaios*, *≤ 10 turnos*, *Venceu a Mega sem
  Mega*.
- Nenhum XP novo, nenhuma moeda (`rewards.md`).
- **Turno decisivo em um toque:** a maior virada do gráfico (`winChart.biggestSwing`)
  já tem as linhas do log. Basta um botão para rever aquele trecho.

### B7. Limpeza

- Uma tabela de toques antes/depois para cada tarefa principal: iniciar pela
  Home, escolher um golpe, trocar, revanche.
- Um primário por menu, como já é.
- Nada novo na barra do console. O que é raro vai para o menu ⋯.

**Fora de questão:**
- timer de pressão;
- caixa de recompensa aleatória;
- "top X%" falso;
- punir quem perde a sequência (os escudos já existem);
- mais de um push por dia.

---

## 4. Frente C: Batalha Dupla

### C0. A jornada, curta

As opções aparecem **onde a decisão mora**. Nunca há uma tela separada de
"modos".

```
AMIGO       Desafiar ─▶ [amigo] · [Simples | Dupla] · [time] ─▶ Enviar
            (a mesma folha de hoje, com uma linha a mais; vem marcado o
             formato usado da última vez)
            Quem é desafiado: abre ─▶ LUTAR!   (sem mudança)

CAMPEÕES    Sala ─▶ tablado do meio: "Dupla de Campeões · Cynthia & Diantha"
                 ─▶ as falas dos dois ─▶ [time] ─▶ LUTAR
            (os campeões sozinhos continuam em simples)

TURNO       [golpe do ①] ─▶ (alvo? só se houver escolha) ─▶ [golpe do ②]
                 ─▶ (alvo?) ─▶ envia sozinho        VOLTAR desfaz o ①
            = 2 a 4 toques por turno
```

**Analogia do alvo.** É como futebol de botão: você escolhe o jogador e aponta
**no próprio campo**, não numa lista. Os alvos válidos brilham sobre os sprites,
com o chip de eficácia (×2, ×½) de cada um.

Regras da jornada:
- **Padrões que poupam toques:**
  - Na primeira vez vem *Simples*, com um ponto "Novo" em *Dupla*.
  - Se só houver um alvo válido, o alvo é automático.
  - Golpes que acertam todos mostram *"acerta os dois"*. Se acertar o parceiro
    (Terremoto, Surf), aparece *"⚠ acerta seu parceiro"* como aviso, sem
    bloquear.
- **Uma Mega por turno (medido):** o simulador recusa duas Megas no mesmo turno
  (`"You can only mega-evolve once per battle"`), mesmo com o Multi Mega Mod. O
  mod devolve a Mega no turno seguinte, também medido em dupla.
  - Por isso, o MEGA do ② fica desligado quando o ① já armou a dele, com a linha
    *"Uma Mega por turno — no próximo, sim."*
  - No PvP vale uma Mega por batalha, como nos jogos.
- **Substituição forçada por slot:** a grade do time diz *"Entra no lugar de
  Hawlucha (①)"*.
- **Teclado:** 1–4 escolhe o golpe, ←→ o alvo, A confirma, B volta.

### C1. Motor (servidor)

- **Formato (medido):**
  - `gen9doublesubers@@@!Team Preview,Sleep Clause Mod,Quick Thaw Mod` para o PvP,
    e o mesmo `+ Multi Mega Mod` para os campeões.
  - O `gameType` é `doubles`. O HP do outro lado chega em porcentagem (conferido
    no log). Sem Team Preview.
  - A lista completa das regras de batalha do Standard Doubles é auditada na F3.
- **Gramática:** `CHOICE_PATTERN_DOUBLES` = `^A(, A)?$`, onde
  `A = move [1-4]( -?[12])?( mega| terastallize| zmove)?|switch [1-6]|pass|default`.
  O alvo vem **antes** do truque (`move 1 2 mega`), que é como o simulador lê
  (medido).
- **"Nunca supor que uma rodada precisa dos dois" desce até o slot.** Um
  `forceSwitch: [true, false]` pede `switch N, pass`. O `owes` e o
  `sidesOwingChoice` continuam por lado, então não mudam.
- **O formato viaja com a run/batalha** (invariante do replay). Não há migração.
- **Endpoints:** nenhuma função nova. `challenge.js` e `battle-turn.js` recebem o
  formato, e a conta fica em 9 de 12.

### C2. IA de duplas (`api/_lib/ai/doubles/` [NEW])

- **Decisão conjunta.**
  - Primeiro, cada opção de cada slot é avaliada contra cada alvo, com o estimador
    que já existe (`getDamage` memoizado).
  - Depois são avaliados os **pares**: ≤ ~20×20 combinações, microssegundos cada.
  - Termos de par:
    - foco versus dano desperdiçado;
    - golpes em área a ×0,75 e a penalidade por acertar o parceiro;
    - Protect quando os dois adversários ameaçam;
    - Fake Out no turno 1;
    - redirecionamento (Follow Me / Rage Powder);
    - Tailwind, Trick Room e telas como utilidade.
- **Invariantes iguais:** névoa (I5), dados com semente (I3) e snapshot tirado
  antes da escolha do jogador (I1).
- **Lookahead** só no `world`: os 3 melhores pares, um turno à frente.
- **O M1 é de simples.** Em dupla, a curva pós-batalha usa a parcela de HP como
  aproximação, até um **M2 de duplas** ser treinado (`ai:dataset --doubles`, F5).
- **Calibração:** novos robôs `greedy-doubles` e `random-doubles` no `ai:arena`.
  Os alvos começam **um pouco abaixo** dos de simples. Uma IA nova erra, e é
  melhor fácil do que injusta.
- **Dupla de Campeões**, id `duo` (um "campeão" a mais, ou seja, dado):
  - O par do dia gira entre C+B, B+D e D+C.
  - Cada campeão traz 3 Pokémon: o líder, um do meio e o ás. No caso da Diantha,
    o ás é a Mega.
  - Cada Pokémon tem um dono. A personalidade (a regra do ás) e as falas seguem o
    dono. Na substituição, a IA prefere um Pokémon do mesmo dono.
  - Ranking e estatísticas ficam em `champions.duo`. Nenhuma coleção nova.

### C3. Cliente

- **`battleState`:**
  - `sides[x].slots = {a, b}`, com `active` como apelido de `slots.a`. Assim os
    leitores de simples não mudam.
  - `parseIdent` passa a guardar a posição.
  - Os testes usam linhas reais de uma batalha dupla do simulador, como o
    `battleState.test.js`.
- **`battleTimeline`:** cada evento ganha um `slot`.
- **`battleProtocol.readMyRequest`:** passa a devolver `actives[]`, cada um com os
  golpes, `canMega` e o `target` de cada golpe.
- **`DsBattleScene`:**
  - Uma geometria `STAGE_DOUBLES`: dois Pokémon por plataforma, o par adversário
    deslocado e 4 caixas de HP compactas.
  - O CSS vai num **chunk lazy próprio**, para proteger os 13,53 KB da rota.
- **`useBattleCommands`:**
  - Vira uma máquina de estados por slot (`slot`, `picks[]`), com o passo do alvo.
  - `DsTouchMenu` e `DsHud` mostram o chip ①/②.
- **`PartyGrid`** com dois "EM CAMPO".
- **`challengeSheet`** lê cada Pokémon ativo.
- **`pvpView.asViewer` / `opponentRoster`** passam a cobrir `p2b`.
- **`moveMatchup`** passa a ser calculado por alvo. A função já é pura.

### C4. PvP

- **Documento da batalha:**
  - Campo novo `gameType ∈ {singles, doubles}`, com `singles` como padrão.
  - Isso muda a regra de criação no `firestore.rules`, com teste de regra.
    **É a única mudança de regra do plano.**
  - O `begin` escolhe o formato a partir desse campo.
- **Aleatório em dupla:** `battle-random` usa o gerador `gen9randomdoublesbattle`,
  que roda (medido) e traz sets de dupla (Follow Me, Protect…).
- **`ChallengeModal`:** uma linha *Formato* com `.segmented` (Simples | Dupla),
  lembrando a última escolha.
- **`BattleListView`:** uma marca "2×2" no card.

---

## 5. Ordem das entregas, do fim para o começo

Cada fase entrega algo jogável sozinha.

| Fase | Entrega | Pronto quando | Risco |
|---|---|---|---|
| **F0** Medir | Instrumentação do B0 e linha de base | Painel com p50/p95 e funil | baixo |
| **F1** Diantha + Mega do dia (simples) | Frente A inteira | `ai:arena` dentro do alvo · teste das Megas no simulador · `isAce` por base · sala com 3 placas · pt/en · patch notes | **baixo**: é dado, com uma armadilha conhecida |
| **F2** UX rápida | B1 batida, B2, B4, B5 | Linha de base da F0 −30% em ritmo e toques · `/verify-ui` a 1440 e 390, escuro e claro | baixo |
| **F3** Dupla entre amigos | C0, C1, C3, C4, **sem IA** | Uma batalha real com duas contas · desmaio com pedido de um lado só · substituição por slot · uma Mega por turno · replay idêntico | médio |
| **F4** IA de duplas + Dupla de Campeões | C2 e o tablado | `ai:arena --doubles` dentro do alvo · zero escolhas ilegais no fuzz | **alto**: é IA nova |
| **F5** Fino | M2 de duplas, B3 dicas de KO, B6 selos | M2 com log-loss abaixo da aproximação por HP | médio |

**Por que a dupla entre amigos vem antes da IA.** A F3 testa todo o cliente de
dupla **com pessoas** antes de um robô depender dele. É ensaiar a peça com atores
antes de trazer o autômato.

A F3 pode abrir primeiro só para `devFriend` (a claim já existe) e depois para
todos.

---

## 6. Riscos e armadilhas já conhecidos

- **Ás por nome de espécie:** é o A4. Sem ele, a Mega da Diantha pode ser trocada
  pela própria IA.
- **`toJSON()` devolve o `log` por referência:** os clones da IA de duplas passam
  por `engine.snapshot()` / `fog.js`, nunca por `fromJSON(toJSON())` cru (wound
  2026-10-14).
- **Promessa sem `await` em `api/` derruba a função.** Os imports do topo dos
  endpoints continuam só builtins (`*.deps.test.js`).
- **Limite de 12 funções:** nada novo em `api/`. Helpers ficam em `api/_lib/`.
- **`require(esm)`:** nenhuma dependência nova no servidor. O simulador e o
  `@pkmn/randoms` já estão lá.
- **Replay imutável:** o formato fica gravado na run. As runs antigas reproduzem
  exatamente como antes.
- **Orçamentos:**
  - O CSS da rota está em 13,53 KB, então a cena de dupla vai em chunk lazy.
  - A Home ganha +3 `getDoc` (medir; se apertar, usar o documento agregado).
- **Coisas que o CLAUDE.md cobra no mesmo commit:**
  - i18n nos dois idiomas;
  - patch notes com doação;
  - nenhuma chave nova de dispositivo em `DEVICE_KEYS` (o formato lembrado é do
    treinador);
  - `/methodology`, se a fórmula de pontuação do ranking mudar com as duplas.
- **"Never assume a round needs both players"** (wound 2026-07-27) agora vale por
  slot.

---

## 7. Arquivos, por fase

**F1**
- [NEW]
  - `api/_lib/challenge/megaPool.js`
  - `megaSets.js` (gerado)
  - `megaPool.test.js`
  - `scripts/build-mega-sets.mjs`
  - `api/_lib/ai/personality/diantha.js`
  - os assets de arte da Diantha
- [MODIFY]
  - Servidor:
    - `challenge/constants.js`, `pool.js` (DIANTHA_POOL), `rotation.js` (slot 6
      e ordem do coringa), `runs.js` (`day.mega`), `dialogue.js`
    - `ai/personality/cynthia.js` (registro), `ai/evaluators/switch.js`,
      `status.js`, `ai/replacement.js`, `ai/view.js` (`isAce`)
  - Cliente:
    - `src/utils/challengeChampions.js`, `challengeArt.js`, `arenaMap.js`
    - `components/home/ChampionDay.jsx`, `hooks/useChallengeSummary.js`
  - Textos e notas:
    - `translations/en.js` / `pt.js`
    - `constants/patchNotes.js`
  - Docs: `docs/modules/daily_challenge.md`

**F2**
- [MODIFY]
  - `utils/battleTimeline.js` (+ testes), `hooks/useBattlePlayback.js`
  - `ds/DsBattleStage.jsx`, `ds/DsPanels.jsx` (resultado)
  - `NextGameCard`, `api/daily-puzzle.js` (texto do push)
  - Builder (`?counter=`)
- [NEW] `utils/nearMiss.js` (+ teste)

**F3**
- [NEW]
  - `api/_lib/doublesRules.js` (formato e gramática)
  - `ds/DsBattleSceneDoubles.jsx` + o CSS lazy dele
  - `hooks/useDoublesCommands.js`
- [MODIFY]
  - `api/_lib/pvpState.js`, `api/battle-turn.js`, `api/battle-random.js`,
    `api/_lib/randomTeams.js`
  - `firestore.rules` (+ teste)
  - `utils/battleState.js`, `battleProtocol.js`, `pvpView.js`, `challengeSheet.js`
  - `ds/DsBwCommands.jsx`
  - `modals/ChallengeModal.jsx`, `battle/BattleListView.jsx`
  - `docs/modules/friend_battles.md`

**F4**
- [NEW]
  - `api/_lib/ai/doubles/` (decide, pares, avaliadores de par)
  - o par do dia em `rotation.js`
  - `scripts/ai-arena.mjs --doubles`
- [MODIFY]
  - `api/_lib/challenge/actions.js` e `engine.js` (formato por run)
  - `arenaMap.js` (o tablado)
  - `docs/modules/daily_challenge.md`

---

## 8. Dúvidas abertas, com recomendação

1. **Qual campeão?** Recomendo a **Diantha**: Kalos e a Mega no 6º são o cânone
   dela. Alternativas:
   - Steven, cuja Mega Metagross é Uber e forte demais para o "não tanto";
   - Lance;
   - Leon, que não tem Mega canônica.
2. **Ocasionais da Diantha** (`design`): Sylveon, Aegislash, Florges e Noivern
   servem?
3. **A Mega do dia aparece antes da batalha?** Recomendo **sim**, porque é o
   gancho do B5. O coringa continua escondido.
4. **Domingo é sempre a assinatura (Mega Gardevoir)**, ou sempre aleatório?
   Recomendo a assinatura: é o "chefe da semana".
5. **"Batalhar os campeões em dupla" quer dizer o quê?**
   - (a) **Dupla de Campeões**, dois campeões juntos. Esta é a minha recomendação:
     cabe na sala e é um id a mais.
   - (b) Cada campeão também em dupla. Isso dobra os quadros e o ranking.
   - (c) Você e um amigo contra dois campeões. É uma batalha multi, com 4 lados e
     dois humanos assíncronos, e fica fora deste plano.
6. **Quadros da Dupla de Campeões:** recomendo **um oficial por dia**, com o
   "Time do dia de duplas" (gerador `gen9randomdoublesbattle`) pré-selecionado e
   o seu time como opção. O primeiro que terminar conta.
7. **Dicas de KO (B3):** ligadas sempre, só em DP/Platinum, ou nunca?
8. **PvP em dupla:** uma Mega por batalha, como nos jogos? Recomendo **sim**.
9. **Arte:** o Enzo fornece o sprite de mapa da Diantha, como fez com a Cynthia e
   o Blue?

---

## 9. Fontes

- Bulbapedia, [Diantha](https://bulbapedia.bulbagarden.net/wiki/Diantha): líder
  Hawlucha, Gardevoir por último e mega-evoluindo na primeira chance, Gourgeist
  médio.
- Bulbapedia, [Double Battle](https://bulbapedia.bulbagarden.net/wiki/Double_Battle):
  a escolha de alvo depois do golpe, e golpes que não pedem alvo.
- Dittobase, [Diantha (X/Y)](https://www.dittobase.com/x-y/gym-leaders-elite-four/diantha):
  conferir os sets e a Goodra na F1, como foi feito para a Cynthia.
- Interno: [`daily_challenge.md`](../modules/daily_challenge.md),
  [`friend_battles.md`](../modules/friend_battles.md),
  [`battle-gimmicks.md`](./battle-gimmicks.md), [`creative_direction.md`](../modules/creative_direction.md),
  e as skills `/ux`, `/design-system`, `/affectui-m3-taste` e `/drive-motivation`.
