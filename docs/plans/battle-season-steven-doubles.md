# Plano — Steven e a Mega do dia, a batalha mais fluida e a Batalha Dupla

> **Status (2026-12-19): F0 a F5 estão feitas.** O Steven e a Mega
> do dia estão no ar no branch, calibrados e testados. A passada de UX da
> batalha (B0–B6) também. A Batalha Dupla entre amigos (F3) e os campeões em
> dupla (F4) estão prontos e liberados primeiro para o admin e os `devFriend`
> (`DOUBLES_FOR_EVERYONE` em `utils/battle.js` abre os dois). As referências
> vivas são as seções "Steven and the Mega of the day", "Champions in doubles"
> e "The battle UX pass" de [`daily_challenge.md`](../modules/daily_challenge.md)
> e "Double battles" de [`friend_battles.md`](../modules/friend_battles.md). A
> F5 (o M2 de duplas) também: a curva de dupla é dele ("The doubles win model"
> em `daily_challenge.md`). Onde a implementação divergiu deste
> texto, a nota "**Feito:**" da seção diz como ficou.
> Os sprites do Steven estão no repositório, em `assets-src/challenge/steven/`.
> O sistema atual está em [`daily_challenge.md`](../modules/daily_challenge.md)
> e [`friend_battles.md`](../modules/friend_battles.md).
> Os números "medidos" vêm do `@pkmn/sim` 0.10.11 em `node_modules`, rodado em
> 2026-12-19. Os números "a medir" ainda não existem: a F0 mede.
>
> **O pedido.** Um novo campeão cujo **6º Pokémon é uma Mega aleatória**
> ("difícil e bem desafiador, mas não tanto"). Uma UX de batalha **fluida,
> limpa e viciante**. E **batalha dupla**, entre amigos e contra os campeões,
> com uma jornada curta.
>
> **As decisões (Enzo, 2026-12-19), que este plano segue:**
>
> | # | Pergunta | Decisão |
> |---|---|---|
> | 1 | Qual campeão? | **Steven**, "mais icônico". |
> | 2 | A Mega aparece antes da batalha? | **Sim**: a Mega do dia é revelada. |
> | 3 | E o domingo? | **Sempre a mesma Mega: Mega Metagross**, o ás do Steven. |
> | 4 | Campeões em dupla? | **Cada campeão também em dupla**, com o ranking organizado. |
> | 5 | Dicas de KO? | **Só nos dias fáceis** (Seg–Qui). |
> | 6 | Arte | **Sprites do Steven** enviados e salvos. |
> | 7 | Ocasionais | **Os oficiais do Steven**, pesquisados (§2). |

---

## 0. Começando pelo fim: o dia do treinador, pronto

Este plano trabalha de trás para frente. Primeiro vem a cena final; cada seção
depois dela é um degrau até essa cena.

> **08:00.** Chega a notificação: *"Hoje o Steven traz **Mega Ampharos** da
> coleção dele."* Na Home, a faixa da Liga do dia mostra três bolas: Cynthia ✓,
> Blue e Steven. Ao lado, a silhueta da Mega brilha junto da pedra.
>
> **08:01.** **Montar contra-time** abre o Builder já mostrando as fraquezas de
> Ampharos-Mega.
>
> **08:04.** Na sala, ele anda até o Steven e vê **[Simples | Dupla]** acima do
> time, com *Simples* marcado. Toca **LUTAR**. Cada golpe é **uma batida**. Por
> ser quinta-feira, um dia fácil, cada golpe mostra *"derruba"*, *"2 golpes"* ou
> *"3+"*.
>
> **08:09.** Entra o 6º Pokémon e acontece o momento Mega. Ele perde por pouco,
> e a tela diz: *"Faltaram 12% de HP."* **Revanche** é um toque só.
>
> **21:00.** Primeiro, Dupla contra a Cynthia. Depois, um amigo o desafia com
> **Formato: Dupla**. No ranking, a **cartela 2×2** de cada campeão mostra onde
> ele está: Simples ou Dupla, Time do dia ou seu time.
>
> **Domingo.** O Steven entra com a **Mega Metagross**, o chefe da semana.

Três frentes levam até essa cena: **A** (o novo campeão), **B** (a UX) e
**C** (as duplas). A ordem das entregas está no §5.

---

## 1. O esquema atual, em uma página

**Analogia.** A batalha funciona como **xadrez por correspondência**. O servidor
guarda só a semente e a lista de jogadas (`secret/state`). Cada pedido monta o
tabuleiro do zero (~64 ms para 42 turnos) e aplica a jogada nova. Por isso uma
regra nova nunca muda uma partida antiga, porque o formato viaja com a partida.

| Peça | Onde | O que importa |
|---|---|---|
| Campeão como **dado** | `challenge/constants.js` `CHAMPIONS`, `pool.js` `POOLS`, `ai/personality/*.js` | Premissa A5: "outro campeão é dado, não código". O Blue entrou assim em 2026-11-05. |
| Time do dia | `challenge/rotation.js` | Formato fixo: **1 ás + 3 frequentes + 1 ocasional + 1 coringa**. O ás fecha o time (slot 6). Os núcleos saem em ciclos sem repetir em 7 dias. |
| Formato | `FORMAT` = `gen9anythinggoes@@@!Team Preview,…,Multi Mega Mod` | A Mega já funciona dos dois lados. A IA mega-evolui sempre que pode (`ai/options.js`). |
| IA | `ai/index.js` `decide` | Só para simples (`active[0]` dos dois lados). Perfis por dia. O M1 foi treinado em simples. |
| PvP | `api/battle-turn.js`, `_lib/pvpState.js` | `PVP_FORMAT` é simples. Pelas regras, o `mode` do documento da batalha só aceita `standard` ou `random`. |
| Cliente | `utils/battleState.js`, `battleTimeline.js`, `ds/DsBattleScene.jsx`, `hooks/useBattleCommands.js` | Guarda **um** `active` por lado. O `parseIdent` descarta a letra da posição (`p1a` vira `p1`). |
| Orçamentos | — | 9 de 12 funções. CSS da rota com 13,53 KB gz. A Home lê 3 documentos por campeão. |

### Onde a dupla quebra hoje

Lista tirada por grep:
- **Servidor (IA):** `ai/index.js`, `options.js`, `observe.js`, `lookahead.js`,
  `features.js`, `view.js`.
- **Cliente:** `battleState.js`, `battleProtocol.js` (`readMyRequest`),
  `challengeSheet.js` e as idents de `battleTimeline.js`.
- **A verificar:** se as regex de `pvpView.asViewer` cobrem `p2b:`.

O motor do servidor (replay, `owes`, transações) **já é agnóstico**: o simulador
pede escolhas por lado, e dentro de cada lado vêm os slots.

---

## 2. Frente A: Steven e a Mega do dia

### A1. Por que o Steven

É o campeão mais icônico de Hoenn: um **colecionador de pedras raras**, de
tipo Aço. A Mega aleatória vira a narrativa dele: *cada dia uma pedra da
coleção*. No ORAS, o ás dele é o **Metagross com a Metagrossita** (Wikidex), e
isso vira o domingo fixo.

### A2. O time oficial, com a mesma lógica

As fontes são a Wikidex (página "Máximo Peñas") e o `public/data/gym-leaders.json`
do próprio projeto (RS e ORAS, vindos da pokemondb).

| Papel | Pokémon | Fonte |
|---|---|---|
| **Frequentes (5)** | **Skarmory** (líder, `leadWeight` 3, abre os times de RS e ORAS), Claydol, Aggron, Cradily, Armaldo | O time de campeão de RS, Esmeralda (Cascata Meteoro) e ORAS: os mesmos cinco nos três jogos. |
| **Ocasionais (1 de 4)** | **Excadrill**, **Archeops** (PWT, Black 2 e White 2), **Carbink**, **Aerodactyl** (revanche da Liga no ORAS; o Aerodactyl também na Mansão Batalha) | Wikidex. **São todos oficiais.** |
| Coringa | Como hoje (`wildcardFor`) | — |
| **6º: Seg–Sáb** | **A Mega do dia** (A3) | — |
| **6º: domingo** | **Mega Metagross**, sempre | Metagross com Metagrossita no ORAS (Wikidex). |

5 frequentes × 4 ocasionais dão **C(5,3)×4 = 40 núcleos**, o mesmo ciclo da
Cynthia e do Blue.

**Medido:** as 10 espécies existem no simulador. Claydol, Aggron, Cradily,
Armaldo, Archeops e Aerodactyl vêm marcadas `Past`, mas batalham sem validador,
como o Eelektross da Cynthia.

**As dificuldades com os nomes dos jogos dele**, em
`challenge.champions.steven.difficulty.*`:

| Chave | Nome | Sets |
|---|---|---|
| `dp` (Seg/Ter) | *Rubi & Safira* | Golpes de RS (`gym-leaders.json`). |
| `platinum` (Qua/Qui) | *Esmeralda* | Golpes de ORAS, primeira Liga (`gym-leaders.json`), mais o item simples. |
| `rematch` (Sex/Sáb) | *Rubi Ômega & Safira Alfa* | Inspirados nos de ORAS, com os **itens do PWT**: Aggron @ Air Balloon, Excadrill @ Focus Sash, Archeops @ Sitrus Berry, Cradily @ Expert Belt, Armaldo @ White Herb. |
| `world` (Dom) | *Torneio Mundial (PWT)* | `design` competitivo. |

### A3. A regra da Mega do dia

É uma função pura, testada: `megaFor(dayKey, championId)`, em
`api/_lib/challenge/megaPool.js` [NEW].

**Faixa justa**, calculada dos dados do simulador (medido):
- `isMega`, com `requiredItem`;
- BST ≤ 640;
- sem as tags Restricted / Mythical / Sub-Legendary;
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
| **Dom** | world | — | **Mega Metagross, sempre** (decisão 3) |

> **Feito:** as faixas ficaram **disjuntas**, para a Mega de cada dia ter a
> cara do dia (uma Mega fraca não cai num sábado): dp ≤ 590 → **29**,
> platinum 591–610 → **12**, rematch 611–640 + Mawile e Medicham → **22**,
> domingo a Metagross. A **Mega Golisopod** saiu (Emergency Exit tira a Mega do
> campo no primeiro golpe forte; a IA não a joga bem). Os sets são curados à mão
> em `megaSets.js` (não gerados), e `spreadOf` dá à sexta o spread completo da
> natureza dela.

**A exceção de propósito: a Mega Metagross.** Ela tem BST 700 e é Uber na
NatDex, ou seja, fica **fora da faixa**. Ela é o chefe da semana, e o "não tanto"
dela vem de dois lugares:
- O set canônico do ORAS, **Meteor Mash · Hammer Arm · Iron Defense · Agility**,
  forte mas com lacunas de cobertura (sem Earthquake e sem Ice Punch).
- A calibração do domingo (A4).

Ajustes manuais na faixa:
- **Mawile (Huge Power) e Medicham (Pure Power)** têm BST baixo, mas batem como
  Ubers. Vão para `minTier: 'rematch'`.
- Cada exclusão ou ajuste ganha uma linha de comentário, como no `BLUE_POOL`.

Outras regras:
- **Sem espécie repetida:** a base da Mega nunca é igual às outras cinco nem ao
  coringa. Mega Aggron, Mega Skarmory e Mega Aerodactyl estão na faixa, mas
  saem do sorteio no dia em que a forma base está no time.
- O coringa passa a ser sorteado **depois** da Mega, e `typesFit` conta os tipos
  dela.
- **Sem repetir em 7 dias:** ciclos embaralhados, a técnica de `cycleOrder`.
- **Revelada** (decisão 2): `day.mega = {species, dexNum, types, stone}` no
  documento público. O coringa continua escondido.

**Sets das Megas.**
- `scripts/build-mega-sets.mjs` [NEW] gera `api/_lib/challenge/megaSets.js` [NEW].
  Fica só no servidor.
- Os golpes e a habilidade vêm do random battle da espécie base (gen9, ou gen7
  para as Megas antigas: os dois geradores rodam, medido). A pedra entra como
  item.
- dp/platinum usam o `EVEN_SPREAD`. rematch/world usam o spread competitivo.
- **Teste no simulador de verdade:** cada set carrega e mega-evolui no turno 1.

### A4. IA: a armadilha da Mega, agora medida

**A armadilha.** O ás é reconhecido por `species.name`. O `pool.js` já avisa:
*"a Mega renames it"*. Pior que isso, **medido em 2026-12-19**: depois de
`-mega`, o simulador troca **tanto `species.name` quanto `baseSpecies.name`**
para `Metagross-Mega`.
- Comparar por `mon.baseSpecies.name` **não resolve**.
- O que fica estável é a string **`mon.species.baseSpecies`**: `'Metagross'`
  (`Dex.species.get('Metagross-Mega').baseSpecies`).

**A correção:** um `isAce(mon, personality)` com essa comparação, nos 5 pontos:
`replacement.js` ×2, `evaluators/status.js`, `evaluators/switch.js` ×3 e
`view.js`, com um teste de simulador de verdade. Sem isso, a IA pode trocar a
Mega do dia (ou a Mega Metagross) depois de evoluir.

O resto:
- **`personality/steven.js` [NEW]:** o `aceSpecies` é a base da Mega do dia
  (no domingo, Metagross), passado a `decide` como já é feito com o Blue.
- **Mega na primeira chance:** já acontece.
- **Falas:** `challenge.steven.*`, incluindo uma chave `mega` disparada na linha
  `-mega` dele, com a pedra da coleção nomeada.
- **Calibração.** Rodar `npm run ai:arena -- --champion steven`, 80 jogos por
  perfil, contra o robô guloso. Alvo: a faixa da Cynthia **+~5 pontos**:

  | Perfil | Alvo |
  |---|---|
  | dp | 45–58% |
  | platinum | 55–68% |
  | rematch | 63–76% |
  | **world (Mega Metagross)** | **72–85%** |

  Contra o robô aleatório, ≥ 95%. **Se passar do alvo:**
  - de Seg a Sáb, baixa-se o teto de BST;
  - no domingo, baixa-se o `T`/lookahead do perfil `world` **só do Steven**.

### A5. Cliente, sala, arte e dados

- **Registro:**
  - O `CHAMPIONS` do servidor e o `challengeChampions.js` do cliente ganham
    `steven`.
  - Os textos ficam em `en.js` **e** `pt.js` (o guard test cobra).
  - Há **25 arquivos** que listam campeões (grep) e todos são revisados.
- **Sala:**
  - Uma 3ª placa no fundo, no centro, com a letra `S` em `arenaMap`.
  - A placa do Steven mostra a silhueta da Mega do dia com a pedra.
  - O dossiê do Pokétch mostra **MEGA**.
- **Arte**, com os arquivos enviados pelo Enzo em `assets-src/challenge/steven/`
  (o `.gitignore` não aceita `.md` fora de `docs/`, então os créditos ficam aqui e, na F1, em `daily_challenge.md`). São os arquivos `steven-overworld.png`, `steven-overworld-kimmylube.png`, `steven-battle.png` e `steven-pixel-portrait.png`:

  | Arquivo | Tamanho | Vira |
  |---|---|---|
  | Sprite de mapa 4×4 | 128×192, células de 32×48 | O layout da Cynthia (272×288, `sheetStyle`). |
  | Sprite de mapa "Steven Hair" | — | Crédito: **kimmylube**. |
  | Pose de batalha | 148×188, fundo cinza | 80×80, virada para a esquerda. |
  | Retrato em pixel | 600×1452 | O VS card e o disco da Home. |

  O Showdown tem o sprite de treinador `steven`: é o que o `gym-leaders.json`
  usa.
- **Momento Mega do campeão:** o flare `mega`, mais o brilho da pedra e a fala.
- **Home:** uma faixa de **Liga do dia** com 3 bolas, uma por campeão, cheia
  quando o campeão foi vencido em qualquer quadro. O detalhe fica na sala.
  `useChallengeSummary` lê 3 documentos por campeão, ou seja, +3 `getDoc`. A F0
  mede; se apertar o orçamento, entra o documento público agregado
  `challengeDays/{day}_all`.
- **Dados:**
  - `challengeDays/{day}_steven`, `challengeRanks/{day}_steven` e
    `challengeStats/{uid}.champions.steven`.
  - **Nenhuma coleção nova** e nenhuma mudança de regra.
- **Patch notes** com o card de doação, e busca por "steven".

---

## 3. Frente B: UX fluida, limpa e que dá vontade de voltar

**O princípio.** O jogador fica em **flow**: o desafio está perto da
habilidade, a resposta é imediata, o objetivo é claro e a maestria é visível
(o pilar Mastery de `/drive-motivation`). Não usamos recompensa do tipo "se
fizer X, ganha Y".

**Analogia.** Um bom turno é um saque de tênis: você bate, ouve o som e vê a
bola. Ninguém espera o juiz anunciar.

As regras vêm de `/ux` (≤ 100 ms no toque, menos toques, espera honesta), de
`/affectui-m3-taste` (um primário por tela, molas espaciais e de efeito), de
`creative_direction.md` (os dispositivos da franquia como linguagem) e de
`/design-system`.

### B0. Medir antes de mexer (F0)

> **Feito:** `challenge_start` carrega `rematch`. `challenge_finish` carrega
> `turns`, `seals` e `wait_p50`/`wait_p95`/`waits` (toque → resposta, por
> turno, `utils/battlePace.js`). As marcas `challenge:tap`/`challenge:wait`
> aparecem no DevTools. Ainda não há `Server-Timing` nem os segundos de
> playback por turno: o playback é determinístico (`toBeats` + `durationOf`) e
> se mede offline.

Instrumentação com `track()` (só com consentimento) e `performance.mark`:

| Métrica | Por quê |
|---|---|
| Toque → primeira batida (p50/p95), quebrado em replay / IA / transação (`Server-Timing` no `choose`) | Saber onde está a espera. |
| Segundos de playback por turno | É o ritmo. |
| Toques por turno, e para iniciar pela Home | É a contagem de Hick e Fitts. |
| % que abandona antes do turno 5 | Mostra fricção no começo. |
| % de revanche depois de uma derrota, e tempo até a próxima batalha | Mostra se o fim puxa o próximo. |

**Meta: −30% em cada uma, contra a linha de base da F0.**

### B1. Ritmo: uma batida por ação

Hoje um golpe com dano e "super eficaz" toca três eventos:
`move` 825 ms (750 ×1,1) + `hp` 550 ms (dano direto, sem texto) + `effect` 825 ms
(750 ×1,1) ≈ **2,2 s** (`durationOf` em `battleTimeline.js`).

A proposta é fundir tudo numa **batida** de ~1,3 s, com a barra descendo
enquanto o texto completo aparece. É uma mudança pura em `battleTimeline.js`
(testado).

**Segurar para acelerar:** com o dedo no campo, a batalha roda a 3×. O toque
simples continua pulando a linha. Com movimento reduzido, nada disso desliga a
informação.

### B2. Resposta no toque

- **≤ 100 ms:** os comandos recolhem, o mascote vai para `pensando` e a mensagem
  mostra *"Você escolheu Terremoto…"*.
- **Depois de 400 ms** (limite de Doherty): uma linha fina de progresso. Nunca
  spinner para menos de 1 s.
- O servidor é medido antes de qualquer otimização.

### B3. Dicas de KO nos dias fáceis (decisão 5)

> **Feito:** o chip fica **ao lado** do de eficácia, não embaixo. No celular os
> dois dividem a linha sob o nome; no desktop a dica é o adesivo do canto de
> baixo do card. Ele some com MEGA/Z/TERA armado. Ao construir isso apareceu
> um vazamento real do I5: depois que o **jogador** megaevoluía, a IA via o set
> dele. Está corrigido na IA 1.0.3 (`docs/wounds.md`).

Cada golpe ganha *"derruba"*, *"2 golpes"* ou *"3+"*, **só de segunda a quinta**
(perfis `dp` e `platinum`), em todos os campeões e nos dois formatos.
- É calculado no servidor a partir **do que o jogador já viu**, com a névoa do
  lado p1. É o espelho do invariante I5 da IA. A run grava `hints: true` para o
  replay e o ranking saberem.
- O chip fica embaixo do chip de eficácia, para não ocupar espaço novo.

### B4. O fim puxa o próximo (pico e fim)

- **Derrota:**
  - O primário é **Revanche**: treino com o mesmo time, um toque.
  - Uma linha honesta de "quase", tirada do log (`utils/nearMiss.js`).
- **Vitória:** **Próximo campeão** (já existe), ou a próxima casa da cartela 2×2.
- **Liga do dia:** fechar os três campeões é um momento vivo. O ouro fica só
  para o que foi conquistado.

### B5. A Mega do dia como gancho diário

> **Feito:**
> - O push diz o nome da Mega, sem a pedra (assim cabe numa linha), e abre no
>   Steven.
> - O contra-time é `/builder?counter=<pedra>&vs=steven`. As fraquezas são
>   botões de um tipo por vez no filtro do próprio builder, porque o celular
>   filtra um tipo só.
> - Ele aparece no resultado depois de perder para a Mega e na Home quando
>   todas as casas contra o Steven foram perdidas.

O ciclo é gatilho → ação → recompensa variável → investimento:
- **Gatilho:** o push `dailyChallenge` diz o nome da Mega e da pedra.
- **Recompensa variável:** a Home mostra a silhueta e depois o nome.
- **Investimento:** **Montar contra-time** leva para
  `/builder?counter=Ampharos-Mega` (com o `teamAnalysis` que já existe) e depois
  para `challengeLink(steven, board=free)`.

### B6. Maestria visível

> **Feito:** são fitas douradas (`<SealRibbon>`), no resultado e no cartão de
> treinador, com a contagem. A contagem fica em
> `publicProfiles/{uid}.challengeSeals` e só o servidor escreve (`firestore.rules`).
> A página de privacidade foi atualizada.

- **Selos por batalha**, escritos pelo servidor no resultado: *Sem desmaios*,
  *≤ 10 turnos*, *Venceu a Mega sem Mega*. Nenhum XP novo, nenhuma moeda.
- **Turno decisivo em um toque:** o trecho do log da maior virada
  (`winChart.biggestSwing`).

### B7. Limpeza

- Uma tabela de toques antes/depois por tarefa.
- Um primário por menu.
- Nada novo na barra; o que é raro vai para o menu ⋯.

**Fora de questão:**
- timer de pressão;
- caixa de recompensa aleatória;
- "top X%" falso;
- punir quem perde a sequência (os escudos existem);
- mais de um push por dia.

---

## 4. Frente C: Batalha Dupla, em todo lugar

### C0. A jornada, curta

As opções aparecem **onde a decisão mora**. Nunca há uma tela de "modos".

```
CAMPEÃO     Sala ─▶ anda até o campeão ─▶ falas ─▶ [Simples | Dupla] acima
            do time (vem marcado o formato usado com esse campeão) ─▶ LUTAR
            Na sala, a placa mostra o estado dos dois formatos.

AMIGO       Desafiar ─▶ [amigo] · [Simples | Dupla] · [time] ─▶ Enviar
            Quem é desafiado: abre ─▶ LUTAR!   (sem mudança)

TURNO       [golpe do ①] ─▶ (alvo? só se houver escolha) ─▶ [golpe do ②]
                 ─▶ (alvo?) ─▶ envia sozinho        VOLTAR desfaz o ①
            = 2 a 4 toques por turno
```

**Analogia do alvo.** É como futebol de botão: você escolhe o jogador e aponta
**no próprio campo**. Os alvos válidos brilham sobre os sprites, com o chip de
eficácia de cada um.

Regras:
- **Padrões que poupam toques:**
  - Na primeira vez vem *Simples*, com um ponto "Novo" em *Dupla*.
  - Se só houver um alvo válido, o alvo é automático.
  - Golpes que acertam todos mostram *"acerta os dois"*. Se acertar o parceiro,
    aparece *"⚠ acerta seu parceiro"* como aviso, sem bloquear.
- **Uma Mega por turno (medido):** o simulador recusa duas Megas no mesmo turno
  mesmo com o Multi Mega Mod, que devolve a Mega no turno seguinte (medido em
  dupla). O MEGA do ② fica desligado quando o ① armou a dele: *"Uma Mega por
  turno — no próximo, sim."*
- **Substituição forçada por slot:** *"Entra no lugar de Skarmory (①)"*.
- **Teclado:** 1–4 escolhe o golpe, ←→ o alvo, A confirma, B volta.

> **Feito (F3):** a jornada ficou como está acima, com quatro diferenças.
> - **Uma Mega por batalha** no PvP, não por turno: sem Multi Mega Mod (decisão
>   do Enzo). O ② não arma a Mega que o ① já armou.
> - **O alvo** se escolhe no campo (os alvos brilham e são tocáveis) **e** num
>   quadro 2×2 que lê como o campo. No celular ele ocupa a tela de baixo; no
>   desktop, o lugar dos golpes no HUD, para o campo continuar à vista.
> - **Os golpes em área** dizem no próprio golpe onde caem: "Os dois" ou
>   "⚠ Parceiro". Não pedem alvo.
> - **A troca forçada** pergunta "Quem entra no lugar de X?" (vale para a
>   simples também).

### C1. Motor (servidor)

- **Formato (medido):**
  - `gen9doublesubers@@@!Team Preview,Sleep Clause Mod,Quick Thaw Mod` para o
    PvP, e o mesmo `+ Multi Mega Mod` para os campeões.
  - O HP do outro lado chega em porcentagem. A Mega Metagross mega-evolui em
    dupla (medido).
  - As regras de batalha do Standard Doubles são auditadas na F3.

> **Feito (F3):** `PVP_DOUBLES_FORMAT` em `api/_lib/pvpState.js`, aleatória em
> `gen9randomdoublesbattle`. A gramática virou `PVP_CHOICE_PATTERN` e é
> conferida **antes** do simulador: a auditoria achou que uma escolha com quebra
> de linha chegava ao BattleStream como um segundo comando (`>forcewin`,
> `>eval`) — corrigido e registrado em `wounds.md` (2026-12-19).
- **Gramática:** `CHOICE_PATTERN_DOUBLES` = `^A(, A)?$`, onde
  `A = move [1-4]( -?[12])?( mega| terastallize| zmove)?|switch [1-6]|pass|default`.
  O alvo vem **antes** do truque (`move 1 2 mega`), que é como o simulador lê.
- **"Nunca supor que uma rodada precisa dos dois" desce até o slot:** um
  `forceSwitch: [true, false]` pede `switch N, pass`.
- **O formato viaja com a run/batalha.** Não há migração.
- **Endpoints:** nenhuma função nova (continua 9 de 12).

### C2. Os campeões em dupla (decisão 4) e a IA de duplas

- **Os mesmos seis do dia**, na mesma ordem. O par que abre são os slots 1 e 2,
  e o ás (a Mega) continua por último.
- **O Time do dia de duplas** sai por campeão do gerador
  `gen9randomdoublesbattle` (roda, medido), com sets de dupla (Follow Me,
  Protect…). É o mesmo para todos os treinadores, como o de simples.
- **`api/_lib/ai/doubles/` [NEW]:**
  - Primeiro, cada opção de cada slot é avaliada contra cada alvo, com o
    estimador que já existe.
  - Depois são avaliados os **pares**: ≤ ~20×20 combinações.
  - Termos de par:
    - foco versus dano desperdiçado;
    - golpes em área a ×0,75 e a penalidade por acertar o parceiro;
    - Protect quando os dois adversários ameaçam;
    - Fake Out no turno 1;
    - redirecionamento;
    - Tailwind, Trick Room e telas.
- **Invariantes iguais:** I1 (snapshot antes da escolha), I3 (dados com semente)
  e I5 (névoa).
- **Lookahead** só no `world`.
- **O M1 é de simples.** Em dupla, a curva usa a parcela de HP até existir o
  **M2 de duplas** (F5).
- **Calibração:** os robôs `greedy-doubles` e `random-doubles`. Os alvos começam
  **um pouco abaixo** dos de simples. Melhor fácil do que injusto.
- **Dados:**
  - Run: `…_d` no fim do id (`{uid}_{day}{_champ}{_free}_d`).
  - Ranking: um documento próprio, `challengeRanks/{day}{_champ}_doubles`, e a
    semana como `week-…{_champ}_doubles`. Assim os leitores de hoje não mudam.
  - Estatísticas: em `champions.{id}.doubles`. **Um dia conta uma vez por
    campeão**, somando os dois formatos, como já vale para os dois quadros.
  - Nenhuma coleção nova.

> **Feito (F4):** como acima, com estas diferenças.
> - **Estatísticas compartilhadas**, não em `champions.{id}.doubles`: o dia
>   já conta uma vez por campeão (`nextStats`), então um registro só basta.
> - **Sem lookahead** em nenhum perfil de dupla; a dificuldade vem de uma
>   tabela de temperatura própria (`DOUBLES_PROFILES`, `doubles/index.js`).
> - A curva é a **parcela de HP**, como previsto; dicas de KO, linhas de
>   treino e o aviso "te passou" do Pokégear ficam só em simples.
> - **Calibração** (100 jogos por casa, contra o robô guloso): Cynthia
>   37/49/48/77%, Blue 29/49/59/71%, Steven 37/48/51/55% (dp/platinum/
>   rematch/world). O dp do Blue, o world do Steven e o rematch da Cynthia
>   (2 pontos, dentro do ruído de 100 jogos) ficam um passo abaixo do alvo —
>   "melhor fácil do que injusto".
>
> **Feito (F5):** o M2 de duplas (`winprob-doubles-v1`, oito variáveis que
> leem as duas posições) desenha a curva e alimenta as falas da campeã. No
> teste (2.000 batalhas de autojogo, divisão por batalha): log-loss **0,464**
> contra **0,579** da parcela de HP (0,514 mesmo calibrada), Brier 0,155
> contra 0,197, ECE 0,022. A parcela de HP ficou como reserva. A IA de dupla
> **não** decide com ele: isso pede um lookahead de dupla e recalibrar as doze
> casas — é o próximo passo para o dp do Blue e o world do Steven.

### C3. O ranking organizado: a cartela 2×2

Cada campeão passa a ter **4 oficiais por dia**: Simples ou Dupla, cada um com
Time do dia ou Seu time. Para isso não virar uma tabela confusa:

```
 ┌ Cynthia ─ Blue ─ [Steven] ┐   ← fileira de campeões (avatar; ✓ dourado se vencido hoje)
 │        Time do dia   Seu time │
 │ Simples    ✓ #4        ·     │   ← cartela 2×2: o seu estado em cada casa
 │ Dupla      ✗           ▶     │     (✓ venceu com o lugar · ✗ perdeu · · livre · ▶ em curso)
 └─────────────────────────────┘
   [lista da casa escolhida: pódio dos 3 + linhas]
```

- **Uma casa da cartela selecionada = uma lista.** A cartela é o filtro, então não
  há mais dois controles segmentados empilhados.
- A casa abre na que você acabou de jogar, ou na próxima livre. O estado fica na
  URL (`?champion=&format=&board=`, via `challengeLink`).
- **No celular**, a cartela tem 4 alvos de ≥ 44 px, fica no topo da folha do
  ranking e a lista rola embaixo.
- **Na mesa**, a cartela fica no trilho do ranking, no lugar do título.
- **A semana** usa a mesma cartela.
- Os componentes são os do design system: `.segmented` só na fileira de
  campeões, a cartela como grid de `--space-*`, o ouro só no ✓ conquistado.

> **Feito (F4):** a cartela tem **3 colunas** — Do dia, Seu time e **Semana**
> (a semana é por formato, então entra como uma casa, não como outro
> controle). A cartela substitui as abas só quando a dupla está aberta (ou já
> tem gente num quadro de dupla); quem não vê a dupla continua com as abas de
> sempre. O estado na URL (`?format=`) ficou para depois.

### C4. Cliente

- **`battleState`:** `sides[x].slots = {a, b}`, com `active` como apelido de
  `slots.a`. `parseIdent` guarda a posição. Os testes usam linhas reais de uma
  batalha dupla.
- **`battleTimeline`:** cada evento ganha um `slot`.
- **`battleProtocol.readMyRequest`:** passa a devolver `actives[]`, com o
  `target` de cada golpe.
- **`DsBattleScene`:** `STAGE_DOUBLES` (dois Pokémon por plataforma, 4 caixas de
  HP compactas), com o CSS num **chunk lazy próprio**.
- **`useBattleCommands`:** uma máquina por slot (`picks[]`) com o passo do alvo,
  e o chip ①/② nos menus.
- **`PartyGrid`** com dois "EM CAMPO", **`challengeSheet`** por Pokémon ativo,
  **`pvpView`** com `p2b`, e **`moveMatchup`** por alvo.
- **`DsTeamPicker`:** o `.segmented` Simples | Dupla acima dos times. O formato
  lembrado é por campeão, numa chave de treinador (sai no `leaveSession`).

### C5. PvP

- **Documento da batalha:** campo `gameType ∈ {singles, doubles}`, com `singles`
  como padrão. Muda o `firestore.rules`, com teste de regra. **É a única mudança
  de regra do plano.**
- **Aleatório em dupla:** `battle-random` usa o `gen9randomdoublesbattle`.
- **`ChallengeModal`:** a linha *Formato*.
- **`BattleListView`:** a marca "2×2".
- **No PvP vale uma Mega por batalha**, como nos jogos. Fica a confirmar (§8).

---

## 5. Ordem das entregas, do fim para o começo

| Fase | Entrega | Pronto quando | Risco |
|---|---|---|---|
| **F0** Medir | B0 e a linha de base | p50/p95 e funil | baixo |
| **F1** Steven + Mega do dia (simples) | Frente A | `ai:arena` dentro do alvo, domingo incluído · teste das 64 Megas e da Mega Metagross · `isAce` por `species.baseSpecies` · sala com 3 placas · arte cortada · pt/en · patch notes | **baixo** |
| **F2** UX rápida | B1, B2, B3 (dicas Seg–Qui), B4, B5 | Linha de base −30% · `/verify-ui` a 1440 e 390, escuro e claro | baixo |
| **F3** Dupla entre amigos | C0, C1, C4, C5, **sem IA** | Batalha real com duas contas · desmaio com pedido de um lado · uma Mega por turno · replay idêntico · liberada primeiro para `devFriend` | médio |
| **F4** Campeões em dupla | C2 e C3 (IA, cartela, dados) | `ai:arena --doubles` dentro do alvo · zero ilegais no fuzz · cartela a 390 px | **alto**: é IA nova |
| **F5** Fino ✅ | M2 de duplas, B6 selos | M2 com log-loss abaixo da aproximação por HP (0,464 contra 0,579) | médio |

**Por que os amigos vêm antes da IA.** A F3 testa o cliente de dupla **com
pessoas** antes de um robô depender dele. É ensaiar a peça com atores antes de
trazer o autômato.

---

## 6. Riscos e armadilhas já conhecidos

- **O ás depois da Mega:** `species.name` **e** `baseSpecies.name` viram
  `-Mega` (medido). Use `species.baseSpecies`.
- **`toJSON()` devolve o `log` por referência:** clonar só por
  `engine.snapshot()` / `fog.js`.
- **Promessa sem `await` em `api/` derruba a função**, e os imports do topo
  continuam só builtins.
- **Limite de 12 funções** e **`require(esm)`:** nada novo em `api/` e nenhuma
  dependência nova no servidor.
- **Replay imutável:** o formato e o `hints` ficam gravados na run.
- **Orçamentos:**
  - O CSS da rota está em 13,53 KB, então a cena de dupla vai em chunk lazy.
  - A Home ganha +3 `getDoc` (medir).
  - A cartela substitui controles em vez de somar.
- **Coisas que o CLAUDE.md cobra no mesmo commit:** i18n nos dois idiomas,
  patch notes com doação e `/methodology` se a pontuação do ranking mudar.
- **"Never assume a round needs both players"** agora vale por slot.

---

## 7. Arquivos, por fase

**F1**
- [NEW]
  - `api/_lib/challenge/megaPool.js` (+ teste)
  - `megaSets.js` (gerado)
  - `scripts/build-mega-sets.mjs`
  - `api/_lib/ai/personality/steven.js`
  - `src/assets/challenge/steven-overworld.png` e `steven-battle.png`
- [MODIFY]
  - Servidor:
    - `challenge/constants.js`, `pool.js` (STEVEN_POOL), `rotation.js` (slot 6,
      domingo, ordem do coringa), `runs.js` (`day.mega`), `dialogue.js`
    - `ai/personality/cynthia.js`, `ai/evaluators/switch.js`, `status.js`,
      `ai/replacement.js`, `ai/view.js` (`isAce`)
  - Cliente:
    - `utils/challengeChampions.js`, `challengeArt.js`, `arenaMap.js`
    - `home/ChampionDay.jsx`, `hooks/useChallengeSummary.js`
  - Textos e notas: `translations/en.js` / `pt.js`, `patchNotes.js`
  - Docs: `docs/modules/daily_challenge.md`

**F2**
- [MODIFY]
  - `utils/battleTimeline.js`, `hooks/useBattlePlayback.js`
  - `ds/DsBattleStage.jsx`, `ds/DsBwCommands.jsx` (dica de KO), `ds/DsPanels.jsx`
  - `challenge/actions.js` (dicas)
  - `api/daily-puzzle.js` (push), Builder (`?counter=`)
- [NEW]
  - `utils/nearMiss.js`
  - `api/_lib/challenge/hints.js` (névoa do lado p1, + teste)

**F3**
- [NEW]
  - `api/_lib/doublesRules.js`
  - `ds/DsBattleSceneDoubles.jsx` + CSS lazy
  - `hooks/useDoublesCommands.js`
- [MODIFY]
  - `pvpState.js`, `battle-turn.js`, `battle-random.js`, `randomTeams.js`
  - `firestore.rules` (+ teste)
  - `battleState.js`, `battleProtocol.js`, `pvpView.js`, `challengeSheet.js`
  - `DsBwCommands.jsx`, `ChallengeModal.jsx`, `BattleListView.jsx`
  - `friend_battles.md`

**F4**
- [NEW]
  - `api/_lib/ai/doubles/`
  - `ChallengeRankingCard` (a cartela 2×2)
  - `scripts/ai-arena.mjs --doubles`
- [MODIFY]
  - `challenge/actions.js`, `engine.js`, `ranking.js`, `runs.js`, `outcome.js`
  - `dailyTeam.js` (dupla)
  - `DsTeamPicker.jsx`, `ChallengeRanking.jsx`, `challengeBoards.js`
  - `daily_challenge.md`

---

## 8. O que ainda falta decidir

Respondido pelo Enzo em 2026-12-19:

1. **PvP em dupla: uma Mega por batalha** — **sim**. O Multi Mega Mod fica só
   para os campeões.
2. **Selos (B6):** **nos dois** — no resultado e no cartão de treinador.
3. **Créditos da arte:** overworld do **aveontrainer**; pose de batalha
   "Steven Stone Re-Sprite" do **StarsOverCotesa**; retrato ORAS do
   **JetFiremaster**; "Steven Hair" do **kimmylube** (registrados em
   `daily_challenge.md`).
4. **A Mega Metagross de domingo:** "pode decidir" — ficou o **set canônico do
   ORAS**. Com ele o domingo fecha em ~72,5% (a meta é ≥ 70).

---

## 9. Fontes

- Wikidex, [Máximo Peñas (Steven)](https://www.wikidex.net/wiki/M%C3%A1ximo_Pe%C3%B1as):
  os times de RS, Esmeralda, PWT (com itens) e ORAS (Metagrossita; revanche com
  Carbink e Aerodactyl).
- `public/data/gym-leaders.json` (pokemondb): os golpes de RS e ORAS.
- Bulbapedia, [Double Battle](https://bulbapedia.bulbagarden.net/wiki/Double_Battle):
  o alvo depois do golpe. A Bulbapedia recusa leitura automática (403), então a
  página do Steven foi lida na Wikidex.
- Interno: [`daily_challenge.md`](../modules/daily_challenge.md),
  [`friend_battles.md`](../modules/friend_battles.md),
  [`battle-gimmicks.md`](./battle-gimmicks.md), [`creative_direction.md`](../modules/creative_direction.md),
  e as skills `/ux`, `/design-system`, `/affectui-m3-taste` e `/drive-motivation`.
