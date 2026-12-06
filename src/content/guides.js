/**
 * The text of the guides (2026-10-30), written for the questions players ask
 * search engines and AI assistants — "how do I build a VGC team with speed
 * tiers and a damage calculator", "how do I choose a team from tournament
 * data", "which team builder should I use". Section headings are those
 * questions; every answer leads to the tool on this site that does it.
 *
 * GuideView draws it and api/_lib/seoSnapshot.js writes the same text into
 * the page's HTML, with the FAQ as FAQPage JSON-LD — so a crawler reads
 * exactly what a visitor sees. Rules for editing:
 *   - Only claim what the site does today, and only what the source checked
 *     says about another tool (Pikalytics: its own pages, 2026-10-30).
 *   - Both languages carry the same sections in the same order
 *     (guides.test.js checks).
 *
 * Node-safe and dependency-free. Titles and descriptions live in
 * guideIndex.js.
 *
 * Shape, per language: { lede, sections: [{ heading, paragraphs?, steps?,
 * links?: [{ to, label }] }], faq: [{ q, a }] }
 */

export const GUIDES = {
    'first-vgc-team': {
        en: {
            lede: 'VGC is the format of the official Pokémon tournaments: double battles where you bring six Pokémon and choose four for each game. This guide takes you from an empty team to one you can play, with the free tools on PokemonBuilder.',
            sections: [
                {
                    heading: 'What is VGC, and which format should you build for?',
                    paragraphs: [
                        'VGC (Video Game Championships) is the format of the official Pokémon tournaments: double battles at level 50, where each player brings six Pokémon and picks four for every game. Each season is played under a regulation, a ruleset that says which Pokémon and items are allowed.',
                        'Meta & usage opens on the current VGC regulation, so the numbers you see there are already for the format you are building for. The Smogon singles tiers, such as OU, are in the same format menu if you play those instead.',
                    ],
                    links: [{ to: '/meta', label: 'Open Meta & usage' }],
                },
                {
                    heading: 'Where do you start a team?',
                    paragraphs: [
                        'Start from two or three Pokémon that work well together, not from six favorites. Best teams shows the teams that finished on top of recent tournaments, the Pokémon they use most and the pairs that keep coming back; any of those pairs is a tested starting point.',
                        'Avoid simply taking the six most used Pokémon: popularity tells you what is strong, not what works together. Pick a core, then build around it.',
                    ],
                    links: [{ to: '/best-teams', label: 'See the best teams' }, { to: '/tournaments', label: 'Tournament teams' }],
                },
                {
                    heading: "How do you cover your team's weaknesses?",
                    paragraphs: [
                        'Add your core to the team builder and fill the open slots. The analysis updates with every Pokémon you add: which types your team is weak to, which it resists, and which threats from the current meta it struggles against.',
                        'A useful rule: if three or more of your Pokémon share a weakness, change one of them or add a Pokémon that resists that type. The type chart shows every matchup when you need to check one.',
                    ],
                    links: [{ to: '/builder', label: 'Open the team builder' }, { to: '/types', label: 'Type chart' }],
                },
                {
                    heading: 'Why does speed matter so much in doubles?',
                    paragraphs: [
                        "In doubles, moving first often decides the game, so most teams have a plan for speed: Tailwind doubles your side's Speed, Trick Room makes the slowest Pokémon move first, and moves like Icy Wind lower the opponents' Speed.",
                        'Speed tiers ranks the level 50 Speed of every Pokémon with no EVs, 252 EVs, a +Speed nature or a Choice Scarf. Use it to decide whether your team wants to be fast or slow, and which Pokémon your attackers need to outspeed; under Tailwind, double the number.',
                    ],
                    links: [{ to: '/speed-tiers', label: 'Open Speed tiers' }],
                },
                {
                    heading: 'How do you test your key matchups?',
                    paragraphs: [
                        'Open the damage calculator and check the matchups that worry you: whether your attackers knock out the common threats, and whether your Pokémon survive their strongest attacks. When a result is close, adjust the EV spread and try again.',
                    ],
                    links: [{ to: '/damage-calculator', label: 'Open the damage calculator' }],
                },
                {
                    heading: 'Which items, abilities and moves should each Pokémon use?',
                    paragraphs: [
                        'Every Pokémon page shows its most used build in the current format (item, ability, nature and EVs, Tera type and moves, each with its share) and its Smogon sets. Start from one of them and change what your team needs.',
                        "VGC rules have long required each Pokémon to hold a different item (the Item Clause), so plan the items as a team and check your regulation's rules.",
                    ],
                    links: [{ to: '/pokedex', label: 'Find a Pokémon' }],
                },
                {
                    heading: 'How do you take the team to the game?',
                    paragraphs: [
                        "Export to Showdown copies your team in the text format Pokémon Showdown reads. Paste it into Showdown's teambuilder to test the team in battles before you train it in the game.",
                        'PokemonBuilder does not connect to your console: to play the team on Nintendo Switch, enter the same sets in the game by hand. Keep the team saved here, or share it by link or image, to have every set at hand.',
                    ],
                    links: [{ to: '/builder', label: 'Build your team' }],
                },
            ],
            faq: [
                { q: 'Is PokemonBuilder free?', a: 'Yes. Every tool on the site is free and works in the browser, on a phone or a computer, with nothing to install. You can save teams without an account; an account keeps them across your devices.' },
                { q: 'Does it work on a phone?', a: "Yes. The whole site works in a phone's browser, and it can be installed as an app from the browser menu." },
                { q: 'Can I use it for the games on Nintendo Switch?', a: 'Yes, to plan the team: build and check it here, test it on Pokémon Showdown with the export, then enter the sets in the game by hand. The site does not connect to the console.' },
                { q: 'Where does the usage data come from?', a: "From Smogon's monthly statistics of Pokémon Showdown battles, merged with results from Limitless tournaments for VGC. Tournament teams come from VGCPastes. The datasets are refreshed about every two weeks." },
                { q: 'Is the site in Portuguese?', a: 'Yes. Every page exists in English and in Portuguese, and you can switch the language at any time.' },
            ],
        },
        pt: {
            lede: 'VGC é o formato dos torneios oficiais de Pokémon: batalhas em dupla em que você leva seis Pokémon e escolhe quatro para cada partida. Este guia leva você de um time vazio a um time pronto para jogar, com as ferramentas grátis do PokemonBuilder.',
            sections: [
                {
                    heading: 'O que é VGC, e para qual formato montar?',
                    paragraphs: [
                        'VGC (Video Game Championships) é o formato dos torneios oficiais de Pokémon: batalhas em dupla no nível 50, em que cada jogador leva seis Pokémon e escolhe quatro para cada partida. Cada temporada segue um regulamento, que diz quais Pokémon e itens são permitidos.',
                        'O Meta e uso abre no regulamento atual de VGC, então os números que você vê ali já são do formato para o qual está montando. As tiers de singles do Smogon, como a OU, estão no mesmo menu de formatos se for o que você joga.',
                    ],
                    links: [{ to: '/meta', label: 'Abrir o Meta e uso' }],
                },
                {
                    heading: 'Por onde começar um time?',
                    paragraphs: [
                        'Comece por dois ou três Pokémon que funcionam bem juntos, não por seis favoritos. Melhores times mostra os times que chegaram ao topo dos torneios recentes, os Pokémon que eles mais usam e as duplas que se repetem; qualquer uma dessas duplas é um ponto de partida testado.',
                        'Evite só pegar os seis Pokémon mais usados: popularidade mostra o que é forte, não o que funciona junto. Escolha um núcleo e monte em volta dele.',
                    ],
                    links: [{ to: '/best-teams', label: 'Ver os melhores times' }, { to: '/tournaments', label: 'Times de torneio' }],
                },
                {
                    heading: 'Como cobrir as fraquezas do time?',
                    paragraphs: [
                        'Coloque o seu núcleo no montador e preencha as vagas. A análise se atualiza a cada Pokémon que entra: contra quais tipos o time é fraco, quais ele resiste e quais ameaças do meta atual ele tem dificuldade de enfrentar.',
                        'Uma regra útil: se três ou mais Pokémon do time têm a mesma fraqueza, troque um deles ou acrescente um Pokémon que resista àquele tipo. A tabela de tipos mostra todos os confrontos quando você precisar conferir um.',
                    ],
                    links: [{ to: '/builder', label: 'Abrir o montador' }, { to: '/types', label: 'Tabela de tipos' }],
                },
                {
                    heading: 'Por que a velocidade importa tanto nas duplas?',
                    paragraphs: [
                        'Nas duplas, atacar primeiro muitas vezes decide a partida, então a maioria dos times tem um plano de velocidade: Tailwind dobra a velocidade do seu lado, Trick Room faz os Pokémon mais lentos agirem primeiro e golpes como Icy Wind reduzem a velocidade dos adversários.',
                        'O Speed tiers ordena a velocidade no nível 50 de todos os Pokémon, sem EVs, com 252 EVs, com natureza de Speed ou com Choice Scarf. Use para decidir se o seu time quer ser rápido ou lento, e quais Pokémon os seus atacantes precisam ultrapassar; com Tailwind, dobre o número.',
                    ],
                    links: [{ to: '/speed-tiers', label: 'Abrir o Speed tiers' }],
                },
                {
                    heading: 'Como testar os confrontos importantes?',
                    paragraphs: [
                        'Abra a calculadora de dano e confira os confrontos que preocupam: se os seus atacantes derrubam as ameaças mais comuns e se os seus Pokémon aguentam os ataques mais fortes delas. Quando o resultado ficar no limite, ajuste os EVs e teste de novo.',
                    ],
                    links: [{ to: '/damage-calculator', label: 'Abrir a calculadora de dano' }],
                },
                {
                    heading: 'Quais itens, habilidades e golpes cada Pokémon deve usar?',
                    paragraphs: [
                        'A página de cada Pokémon mostra a build mais usada no formato atual (item, habilidade, natureza e EVs, tipo Tera e golpes, cada um com a porcentagem) e os sets do Smogon. Parta de um deles e mude o que o seu time precisa.',
                        'As regras do VGC exigem há muito tempo que cada Pokémon segure um item diferente (a Item Clause), então planeje os itens pensando no time todo e confira as regras do seu regulamento.',
                    ],
                    links: [{ to: '/pokedex', label: 'Procurar um Pokémon' }],
                },
                {
                    heading: 'Como levar o time para o jogo?',
                    paragraphs: [
                        'Exportar para o Showdown copia o seu time no formato de texto que o Pokémon Showdown lê. Cole no montador do Showdown para testar o time em batalhas antes de treiná-lo no jogo.',
                        'O PokemonBuilder não se conecta ao console: para jogar o time no Nintendo Switch, cadastre os mesmos sets no jogo à mão. Deixe o time salvo aqui, ou compartilhe por link ou imagem, para ter todos os sets à mão.',
                    ],
                    links: [{ to: '/builder', label: 'Montar o seu time' }],
                },
            ],
            faq: [
                { q: 'O PokemonBuilder é grátis?', a: 'Sim. Todas as ferramentas do site são grátis e funcionam no navegador, no celular ou no computador, sem instalar nada. Dá para salvar times sem conta; com uma conta eles ficam em todos os seus aparelhos.' },
                { q: 'Funciona no celular?', a: 'Sim. O site inteiro funciona no navegador do celular e pode ser instalado como aplicativo pelo menu do navegador.' },
                { q: 'Dá para usar com os jogos do Nintendo Switch?', a: 'Sim, para planejar o time: monte e confira aqui, teste no Pokémon Showdown com a exportação e depois cadastre os sets no jogo à mão. O site não se conecta ao console.' },
                { q: 'De onde vêm os dados de uso?', a: 'Das estatísticas mensais do Smogon sobre as batalhas do Pokémon Showdown, junto com os resultados dos torneios do Limitless no VGC. Os times de torneio vêm do VGCPastes. Os dados são atualizados a cada 15 dias, mais ou menos.' },
                { q: 'O site é em português?', a: 'Sim. Todas as páginas existem em português e em inglês, e você pode trocar o idioma a qualquer momento.' },
            ],
        },
    },

    'team-from-tournament-data': {
        en: {
            lede: 'Tournament results show which teams win when the best players play. This guide shows how to read them, and how to turn a winning team into yours.',
            sections: [
                {
                    heading: 'How is tournament data different from ladder data?',
                    paragraphs: [
                        'Ladder data comes from a very large number of games on Pokémon Showdown, played by people of every level; the rating filter on Meta & usage keeps only the stronger players. Tournament data covers far fewer teams, but they are the teams top players registered and brought to events.',
                        'The two complement each other: the ladder shows what is popular and how it is built, and tournaments show what wins when it matters.',
                    ],
                    links: [{ to: '/meta', label: 'Open Meta & usage' }],
                },
                {
                    heading: 'Where do you find the teams that finished on top?',
                    paragraphs: [
                        'Best teams lists the top finishes of the current regulation, the Pokémon those teams use most and the pairs that keep coming back. Each card shows the player, the placing, the event and the six Pokémon; Tournament teams has the full list.',
                    ],
                    links: [{ to: '/best-teams', label: 'See the best teams' }, { to: '/tournaments', label: 'All tournament teams' }],
                },
                {
                    heading: 'What should you look for in the results?',
                    paragraphs: [
                        'Read the patterns before the winner. A Pokémon on a large share of the top teams, or a pair that appears again and again, is solid; a single winning team can depend on its player and on the matchups of one event.',
                        'Look at how the top teams answer the most used Pokémon: that is what your team will face.',
                    ],
                },
                {
                    heading: 'How do you import a tournament team and make it yours?',
                    steps: [
                        'Open a team from Best teams or Tournament teams.',
                        'Import it into the builder in one click: every set comes with it, with item, ability, moves and spread.',
                        'Check the analysis for shared weaknesses and threats from the meta.',
                        'Change one Pokémon at a time, and keep the core that made the team work.',
                    ],
                    links: [{ to: '/tournaments', label: 'Pick a tournament team' }],
                },
                {
                    heading: 'How do you check that your version still works?',
                    paragraphs: [
                        'After each change, test the matchups that matter in the damage calculator and compare speeds in Speed tiers. If the new Pokémon breaks your speed plan or loses a key knockout, try another option for that slot.',
                    ],
                    links: [{ to: '/damage-calculator', label: 'Damage calculator' }, { to: '/speed-tiers', label: 'Speed tiers' }],
                },
                {
                    heading: 'How current is the data?',
                    paragraphs: [
                        'The tournament teams and the usage data are refreshed about every two weeks, and the pages say which regulation they count. When a new regulation starts the meta changes, so check that a team was built for the regulation you will play.',
                    ],
                },
            ],
            faq: [
                { q: 'Where do the tournament teams come from?', a: 'From VGCPastes, a community-maintained repository of the teams players used at VGC tournaments, with their full sets. PokemonBuilder refreshes its copy every day.' },
                { q: 'Can I use a team that someone else won with?', a: 'Yes. Many players start from a published team and adapt it, and the one-click import is made for that. Check the rules of your event for anything specific.' },
                { q: 'Can I take an imported team to Pokémon Showdown?', a: "Yes. Import it into the builder, make your changes and use Export to Showdown to copy it in Showdown's format." },
            ],
        },
        pt: {
            lede: 'Resultados de torneio mostram quais times vencem quando os melhores jogadores jogam. Este guia mostra como ler esses resultados e como transformar um time vencedor no seu.',
            sections: [
                {
                    heading: 'Qual a diferença entre dados de torneio e dados de ladder?',
                    paragraphs: [
                        'Os dados de ladder vêm de um número muito grande de partidas no Pokémon Showdown, jogadas por pessoas de todos os níveis; o filtro de rating do Meta e uso mantém só os jogadores mais fortes. Os dados de torneio cobrem bem menos times, mas são os times que os melhores jogadores registraram e levaram aos eventos.',
                        'Os dois se completam: o ladder mostra o que é popular e como é montado, e os torneios mostram o que vence quando importa.',
                    ],
                    links: [{ to: '/meta', label: 'Abrir o Meta e uso' }],
                },
                {
                    heading: 'Onde encontrar os times que chegaram ao topo?',
                    paragraphs: [
                        'Melhores times lista as melhores colocações do regulamento atual, os Pokémon que esses times mais usam e as duplas que se repetem. Cada card mostra o jogador, a colocação, o evento e os seis Pokémon; Times de torneio tem a lista completa.',
                    ],
                    links: [{ to: '/best-teams', label: 'Ver os melhores times' }, { to: '/tournaments', label: 'Todos os times de torneio' }],
                },
                {
                    heading: 'O que observar nos resultados?',
                    paragraphs: [
                        'Leia os padrões antes do campeão. Um Pokémon presente em boa parte dos times do topo, ou uma dupla que aparece várias vezes, é sólido; um único time vencedor pode depender do jogador e dos confrontos de um evento.',
                        'Veja como os times do topo respondem aos Pokémon mais usados: é isso que o seu time vai enfrentar.',
                    ],
                },
                {
                    heading: 'Como importar um time de torneio e deixá-lo com a sua cara?',
                    steps: [
                        'Abra um time em Melhores times ou em Times de torneio.',
                        'Importe para o montador com um clique: todos os sets vêm junto, com item, habilidade, golpes e EVs.',
                        'Confira na análise as fraquezas em comum e as ameaças do meta.',
                        'Troque um Pokémon de cada vez e mantenha o núcleo que fazia o time funcionar.',
                    ],
                    links: [{ to: '/tournaments', label: 'Escolher um time de torneio' }],
                },
                {
                    heading: 'Como conferir se a sua versão ainda funciona?',
                    paragraphs: [
                        'Depois de cada troca, teste os confrontos importantes na calculadora de dano e compare as velocidades no Speed tiers. Se o Pokémon novo quebra o seu plano de velocidade ou perde um KO importante, tente outra opção para aquela vaga.',
                    ],
                    links: [{ to: '/damage-calculator', label: 'Calculadora de dano' }, { to: '/speed-tiers', label: 'Speed tiers' }],
                },
                {
                    heading: 'Os dados estão atualizados?',
                    paragraphs: [
                        'Os times de torneio e os dados de uso são atualizados a cada 15 dias, mais ou menos, e as páginas dizem qual regulamento contam. Quando começa um regulamento novo o meta muda, então confira se o time foi montado para o regulamento que você vai jogar.',
                    ],
                },
            ],
            faq: [
                { q: 'De onde vêm os times de torneio?', a: 'Do VGCPastes, um repositório mantido pela comunidade com os times usados em torneios de VGC, com os sets completos. O PokemonBuilder atualiza a sua cópia todo dia.' },
                { q: 'Posso usar um time com que outra pessoa venceu?', a: 'Sim. Muitos jogadores partem de um time publicado e adaptam, e a importação em um clique existe para isso. Confira as regras do seu evento para qualquer detalhe específico.' },
                { q: 'Posso levar um time importado para o Pokémon Showdown?', a: 'Sim. Importe para o montador, faça as suas mudanças e use Exportar Showdown para copiar o time no formato do Showdown.' },
            ],
        },
    },

    'pokemon-team-builders-compared': {
        en: {
            lede: 'Most competitive players use more than one tool. This guide says what each popular option is for, so you can pick the right one for each job.',
            sections: [
                {
                    heading: 'Which Pokémon team builder should you use?',
                    paragraphs: [
                        "It depends on what you want to do. To battle, use Pokémon Showdown. To study usage statistics, Pikalytics and Smogon's monthly statistics are the references. To build a team and check it in one place, with type coverage, speed tiers, damage and tournament data together, use PokemonBuilder.",
                    ],
                },
                {
                    heading: "What is Pokémon Showdown's teambuilder for?",
                    paragraphs: [
                        "Pokémon Showdown is the online battle simulator most competitive players use, and its teambuilder is part of it. You create teams for any format, the simulator checks them against the format's rules, and you can import and export teams as text. It is where you test a team in real battles on the ladder.",
                    ],
                },
                {
                    heading: 'What is Pikalytics for?',
                    paragraphs: [
                        'Pikalytics is a usage statistics site for VGC and Smogon formats, with Pokémon Showdown ladder data filtered by rating and tournament data. For each Pokémon it lists usage, teammates, items, abilities and spreads. Its free team builder suggests sets based on tournament usage, imports and exports Showdown teams, and shares teams by link.',
                    ],
                },
                {
                    heading: 'What is PokemonBuilder for?',
                    paragraphs: [
                        'PokemonBuilder is a free team builder that analyses the team while you build it: type coverage, shared weaknesses and threats from the meta, with a damage calculator and speed tiers one click away. Every Pokémon page shows its most used build and its Smogon sets, and tournament teams import into the builder in one click.',
                        "It also has a full Pokédex, a type chart and the best teams of the current regulation, and the whole site is in English and Portuguese. It exports teams in Showdown's format; there is no ladder here, and pasting a Showdown team in is not supported yet.",
                    ],
                    links: [{ to: '/builder', label: 'Open the team builder' }, { to: '/best-teams', label: 'Best teams' }],
                },
                {
                    heading: 'Can you move a team between them?',
                    paragraphs: [
                        "Yes, through Showdown's text format. Export a team from PokemonBuilder and paste it into Pokémon Showdown, or into any tool that imports Showdown teams, such as Pikalytics.",
                    ],
                },
            ],
            faq: [
                { q: 'Is there a free Pokémon team builder in Portuguese?', a: 'Yes. PokemonBuilder is free, and every page, from the team builder to the damage calculator, exists in Portuguese and in English.' },
                { q: 'Does PokemonBuilder work on a phone?', a: "Yes. It works in a phone's browser and can be installed as an app; the damage calculator and the speed tiers work there too." },
                { q: 'Do I need an account?', a: 'Not to use the tools. PokemonBuilder saves your teams without an email address; an account keeps them across your devices.' },
            ],
        },
        pt: {
            lede: 'A maioria dos jogadores competitivos usa mais de uma ferramenta. Este guia diz para que serve cada opção popular, para você escolher a certa para cada tarefa.',
            sections: [
                {
                    heading: 'Qual team builder de Pokémon usar?',
                    paragraphs: [
                        'Depende do que você quer fazer. Para batalhar, use o Pokémon Showdown. Para estudar estatísticas de uso, o Pikalytics e as estatísticas mensais do Smogon são as referências. Para montar um time e conferir tudo num lugar só, com cobertura de tipos, speed tiers, dano e dados de torneio juntos, use o PokemonBuilder.',
                    ],
                },
                {
                    heading: 'Para que serve o montador do Pokémon Showdown?',
                    paragraphs: [
                        'O Pokémon Showdown é o simulador de batalhas online que a maioria dos jogadores competitivos usa, e o montador de times faz parte dele. Você cria times para qualquer formato, o simulador confere se eles seguem as regras do formato, e dá para importar e exportar times em texto. É onde você testa um time em batalhas de verdade no ladder.',
                    ],
                },
                {
                    heading: 'Para que serve o Pikalytics?',
                    paragraphs: [
                        'O Pikalytics é um site de estatísticas de uso para formatos de VGC e do Smogon, com dados do ladder do Pokémon Showdown filtrados por rating e dados de torneio. Para cada Pokémon ele lista uso, parceiros, itens, habilidades e EVs. O montador grátis dele sugere sets com base no uso em torneios, importa e exporta times do Showdown e compartilha times por link.',
                    ],
                },
                {
                    heading: 'Para que serve o PokemonBuilder?',
                    paragraphs: [
                        'O PokemonBuilder é um montador de times grátis que analisa o time enquanto você monta: cobertura de tipos, fraquezas em comum e ameaças do meta, com a calculadora de dano e o speed tiers a um clique. A página de cada Pokémon mostra a build mais usada e os sets do Smogon, e os times de torneio entram no montador com um clique.',
                        'Ele também tem uma Pokédex completa, a tabela de tipos e os melhores times do regulamento atual, e o site inteiro está em português e em inglês. Ele exporta times no formato do Showdown; não há ladder aqui, e ainda não dá para colar um time do Showdown.',
                    ],
                    links: [{ to: '/builder', label: 'Abrir o montador' }, { to: '/best-teams', label: 'Melhores times' }],
                },
                {
                    heading: 'Dá para levar um time de um para o outro?',
                    paragraphs: [
                        'Sim, pelo formato de texto do Showdown. Exporte um time do PokemonBuilder e cole no Pokémon Showdown, ou em qualquer ferramenta que importe times do Showdown, como o Pikalytics.',
                    ],
                },
            ],
            faq: [
                { q: 'Existe um team builder de Pokémon grátis em português?', a: 'Sim. O PokemonBuilder é grátis, e todas as páginas, do montador de times à calculadora de dano, existem em português e em inglês.' },
                { q: 'O PokemonBuilder funciona no celular?', a: 'Sim. Ele funciona no navegador do celular e pode ser instalado como aplicativo; a calculadora de dano e o speed tiers funcionam lá também.' },
                { q: 'Preciso de uma conta?', a: 'Não para usar as ferramentas. O PokemonBuilder salva os seus times sem e-mail; com uma conta eles ficam em todos os seus aparelhos.' },
            ],
        },
    },

    'pokemon-type-chart-guide': {
        en: {
            lede: 'Every Pokémon battle starts with type matchups: which attacks deal double or quadruple damage, which barely scratch, and which do nothing at all. This guide explains how the 18 types interact and how to check single and dual-type Pokémon.',
            sections: [
                {
                    heading: 'How do weaknesses, resistances and immunities work?',
                    paragraphs: [
                        'When a move hits a single-type Pokémon, the type chart applies one multiplier: 2× when the move is super effective, ½× when the defender resists it, 0× when the defender is immune, and 1× for everything else.',
                        'An immunity completely blocks damaging moves of that type: Ground moves do 0× to Flying-type Pokémon, Ghost and Normal cannot hit each other with damaging moves of those types, Fairy is immune to Dragon, Dark is immune to Psychic, Steel is immune to Poison, and Ground is immune to Electric.',
                    ],
                    links: [{ to: '/types', label: 'Open the type chart' }],
                },
                {
                    heading: 'How do dual-type Pokémon get 4× weaknesses or ¼× resistances?',
                    paragraphs: [
                        'A Pokémon with two types multiplies the two values together. Charizard is Fire and Flying: Rock is 2× against Fire and 2× against Flying, so Rock deals 4× damage to Charizard. Grass is ½× against Fire and ½× against Flying, so Charizard takes only ¼× from Grass.',
                        'If one type is weak (2×) and the other resists (½×), the two cancel out to neutral 1× damage. And if either type has a 0× immunity, the final multiplier is 0× regardless of the other type: Ground/Flying takes 0× from Electric even though Flying alone is weak to it.',
                    ],
                    links: [{ to: '/types', label: 'Test two-type combinations' }, { to: '/pokedex', label: 'Search the Pokédex' }],
                },
                {
                    heading: 'What is STAB, and how does Terastallization change it?',
                    paragraphs: [
                        'STAB stands for Same-Type Attack Bonus: when a Pokémon uses a damaging move that matches one of its own types, the move gets a 1.5× power bonus before type effectiveness is applied.',
                        'When a Pokémon Terastallizes in Generation 9, its defensive weaknesses become those of its single Tera type, while it keeps the 1.5× STAB on its original types and gains STAB on its Tera type (or 2× if the Tera type matches one of its original types).',
                    ],
                    links: [{ to: '/damage-calculator', label: 'Test STAB and Tera in the calculator' }],
                },
                {
                    heading: 'How do you balance types across a six-Pokémon team?',
                    paragraphs: [
                        'A balanced team avoids stacking the same weakness on three or more Pokémon and carries resistances or immunities to the types its main attackers are weak to. Classic defensive cores — such as Fire, Water and Grass, or Fairy, Dragon and Steel — cover each other because each member resists what threatens the others.',
                        'As you add Pokémon in the team builder, the coverage table counts how many members are weak to or resist each of the 18 types, so shared holes stand out right away.',
                    ],
                    links: [{ to: '/builder', label: 'Check your team coverage' }, { to: '/guides/first-vgc-team', label: 'First VGC team guide' }],
                },
            ],
            faq: [
                { q: 'How many Pokémon types are there?', a: 'There are 18 official Pokémon types: Normal, Fire, Water, Electric, Grass, Ice, Fighting, Poison, Ground, Flying, Psychic, Bug, Rock, Ghost, Dragon, Dark, Steel and Fairy.' },
                { q: 'Which type has the most resistances?', a: 'Steel resists 10 of the 18 types and is immune to Poison, making it the strongest defensive type in the game.' },
                { q: 'Can I check two types at once on PokemonBuilder?', a: 'Yes. Open the Type chart page and pick any two types in the Combine two types tool to see all 4×, 2×, ½×, ¼× and 0× matchups and the Pokémon with that exact typing.' },
            ],
        },
        pt: {
            lede: 'Toda batalha Pokémon começa pelos confrontos de tipo: quais golpes causam o dobro ou quatro vezes o dano, quais quase não machucam e quais não fazem nada. Este guia explica como os 18 tipos interagem e como conferir Pokémon de um ou dois tipos.',
            sections: [
                {
                    heading: 'Como funcionam fraquezas, resistências e imunidades?',
                    paragraphs: [
                        'Quando um golpe acerta um Pokémon de um único tipo, a tabela de tipos aplica um multiplicador: 2× quando o golpe é super efetivo, ½× quando o defensor resiste, 0× quando o defensor é imune e 1× nos demais casos.',
                        'Uma imunidade bloqueia totalmente golpes de dano daquele tipo: golpes Terrestres causam 0× em Voadores, Fantasma e Normal não acertam um ao outro com golpes desses tipos, Fada é imune a Dragão, Sombrio é imune a Psíquico, Metálico é imune a Venenoso e Terrestre é imune a Elétrico.',
                    ],
                    links: [{ to: '/types', label: 'Abrir a tabela de tipos' }],
                },
                {
                    heading: 'Como surgem as fraquezas 4× e as resistências ¼× em tipos duplos?',
                    paragraphs: [
                        'Um Pokémon de dois tipos multiplica os dois valores. O Charizard é Fogo e Voador: Pedra causa 2× em Fogo e 2× em Voador, então Pedra causa 4× no Charizard. Planta causa ½× em Fogo e ½× em Voador, então o Charizard recebe apenas ¼× de Planta.',
                        'Se um tipo é fraco (2×) e o outro resiste (½×), os dois se anulam e o dano fica neutro (1×). E se qualquer um dos dois tipos tiver imunidade (0×), o resultado final é 0× mesmo que o outro seja fraco: Terrestre/Voador recebe 0× de Elétrico.',
                    ],
                    links: [{ to: '/types', label: 'Testar combinações de dois tipos' }, { to: '/pokedex', label: 'Pesquisar na Pokédex' }],
                },
                {
                    heading: 'O que é STAB, e como a Terastalização muda isso?',
                    paragraphs: [
                        'STAB (Same-Type Attack Bonus) é o bônus de ataque do mesmo tipo: quando um Pokémon usa um golpe de dano do mesmo tipo que ele, o golpe recebe 1,5× de poder antes de aplicar a tabela de tipos.',
                        'Quando um Pokémon Terastaliza na 9ª geração, as fraquezas defensivas dele passam a ser apenas as do tipo Tera, mas ele mantém o STAB de 1,5× nos tipos originais e ganha STAB no tipo Tera (ou 2× se o tipo Tera for igual a um dos tipos originais).',
                    ],
                    links: [{ to: '/damage-calculator', label: 'Testar STAB e Tera na calculadora' }],
                },
                {
                    heading: 'Como equilibrar os tipos num time de seis Pokémon?',
                    paragraphs: [
                        'Um time equilibrado evita repetir a mesma fraqueza em três ou mais Pokémon e traz resistências ou imunidades para os tipos que ameaçam os seus principais atacantes. Núcleos clássicos — como Fogo, Água e Planta, ou Fada, Dragão e Metálico — se cobrem porque cada um resiste ao que ameaça os outros.',
                        'Conforme você adiciona Pokémon no montador, a tabela de cobertura conta quantos membros são fracos ou resistem a cada um dos 18 tipos, deixando qualquer brecha visível na hora.',
                    ],
                    links: [{ to: '/builder', label: 'Conferir a cobertura do seu time' }, { to: '/guides/first-vgc-team', label: 'Guia do primeiro time VGC' }],
                },
            ],
            faq: [
                { q: 'Quantos tipos de Pokémon existem?', a: 'Existem 18 tipos oficiais de Pokémon: Normal, Fogo, Água, Elétrico, Planta, Gelo, Lutador, Venenoso, Terrestre, Voador, Psíquico, Inseto, Pedra, Fantasma, Dragão, Sombrio, Metálico e Fada.' },
                { q: 'Qual tipo tem mais resistências?', a: 'O tipo Metálico (Steel) resiste a 10 dos 18 tipos e é imune a Venenoso, sendo o tipo mais forte defensivamente do jogo.' },
                { q: 'Dá para combinar dois tipos de uma vez no PokemonBuilder?', a: 'Sim. Na página da Tabela de tipos, escolha dois tipos em Combinar dois tipos para ver na hora todas as fraquezas 4× e 2×, resistências ½× e ¼×, imunidades e quais Pokémon têm essa combinação.' },
            ],
        },
    },

    'pokemon-speed-tiers-evs-natures': {
        en: {
            lede: 'In competitive Pokémon, moving first can turn a two-hit knockout into a clean sweep before the opponent acts. This guide explains how level 50 Speed is calculated from base stats, IVs, EVs, natures and Choice Scarf.',
            sections: [
                {
                    heading: 'How is the Speed stat calculated at level 50?',
                    paragraphs: [
                        'Official VGC battles are played at level 50. With a standard 31 IV, a Pokémon with 0 EVs and a neutral nature has a level 50 Speed equal to Base Speed + 20 (rounded down when the base stat is odd allows for half-points, following the game formula).',
                        'Investing the maximum 252 EVs adds 31 points to that stat at level 50 before the nature modifier, so a neutral 252-EV Pokémon sits at Base Speed + 52. A Speed-boosting nature (Timid, Jolly, Hasty or Naive) multiplies the final number by 1.1, rounded down.',
                    ],
                    links: [{ to: '/speed-tiers', label: 'Compare all level 50 Speed tiers' }],
                },
                {
                    heading: 'What are the four main Speed benchmarks to compare?',
                    paragraphs: [
                        'Speed tiers lets you switch between the four benchmarks players check most at level 50: Base (0 EVs, neutral nature), Neutral (252 EVs, neutral nature), Positive (252 EVs with a +Speed nature), and Scarf (252 EVs with a +Speed nature holding Choice Scarf, which multiplies Speed by 1.5).',
                        'Every Pokémon page also includes an interactive level 50 EV bench that compares your exact Speed stat against common competitive anchors as you add or remove EVs.',
                    ],
                    links: [{ to: '/speed-tiers', label: 'Open Speed tiers' }, { to: '/pokedex', label: 'Open a Pokémon in the Pokédex' }],
                },
                {
                    heading: 'What happens when two Pokémon have the exact same Speed?',
                    paragraphs: [
                        'When two Pokémon are in the same priority bracket and have the exact same final Speed stat, the game decides who moves first with a 50/50 coin flip on every turn — a speed tie. Speed tiers groups Pokémon that share the same number on the same row so you can spot speed ties immediately.',
                        'Adding even 1 extra point of Speed avoids the coin flip and guarantees moving first, which is why players check the exact number of the threat they want to outrun.',
                    ],
                    links: [{ to: '/meta', label: 'See the most used threats in Meta' }],
                },
                {
                    heading: 'How do you balance Speed EVs with bulk and damage?',
                    paragraphs: [
                        'Every Pokémon has 508 usable EVs across all six stats (up to 252 in any single stat). Instead of always putting 252 EVs into Speed, many VGC players invest just enough Speed EVs to outrun a specific benchmark by 1 point and put the remaining EVs into HP, Defense or Special Defense.',
                        'Use Speed tiers to find the target number you need to beat, then open the damage calculator to put the leftover EVs into bulk or attack.',
                    ],
                    links: [{ to: '/damage-calculator', label: 'Open the damage calculator' }, { to: '/builder', label: 'Open the team builder' }],
                },
            ],
            faq: [
                { q: 'Which natures increase Speed?', a: 'Timid (+Speed, -Attack), Jolly (+Speed, -Special Attack), Hasty (+Speed, -Defense) and Naive (+Speed, -Special Defense) all boost Speed by 10%.' },
                { q: 'How much does Choice Scarf increase Speed?', a: 'Choice Scarf multiplies the holder\'s Speed by 1.5× (rounded down), at the cost of locking the Pokémon into the first move it selects until it switches out.' },
                { q: 'How do I check Tailwind Speed?', a: 'Tailwind doubles your side\'s Speed for 4 turns. Take the Pokémon\'s level 50 Speed from Speed tiers and multiply it by 2 to see what it outruns under Tailwind.' },
            ],
        },
        pt: {
            lede: 'No competitivo de Pokémon, agir primeiro pode transformar um nocaute em dois turnos numa vitória limpa antes que o adversário ataque. Este guia explica como a velocidade no nível 50 é calculada com status base, IVs, EVs, natureza e Choice Scarf.',
            sections: [
                {
                    heading: 'Como a velocidade é calculada no nível 50?',
                    paragraphs: [
                        'As batalhas oficiais de VGC acontecem no nível 50. Com IV 31 padrão, um Pokémon sem EVs (0 EVs) e com natureza neutra fica com a velocidade igual a Velocidade Base + 20 no nível 50, seguindo a fórmula oficial de arredondamento do jogo.',
                        'Investir o máximo de 252 EVs soma 31 pontos ao atributo no nível 50 antes da natureza, deixando o Pokémon com Velocidade Base + 52. Uma natureza favorável de Speed (Timid, Jolly, Hasty ou Naive) multiplica o valor final por 1,1, arredondado para baixo.',
                    ],
                    links: [{ to: '/speed-tiers', label: 'Comparar todos os Speed tiers no nível 50' }],
                },
                {
                    heading: 'Quais são as quatro faixas principais de velocidade para comparar?',
                    paragraphs: [
                        'A página de Speed tiers permite alternar entre as quatro referências que os jogadores mais conferem no nível 50: Base (0 EVs, natureza neutra), Neutra (252 EVs, natureza neutra), Positiva (252 EVs com natureza +Speed) e Scarf (252 EVs +Speed segurando Choice Scarf, que multiplica a velocidade por 1,5).',
                        'A página de cada Pokémon na Pokédex também traz uma bancada interativa no nível 50 que compara a sua velocidade exata com referências do competitivo enquanto você ajusta os EVs.',
                    ],
                    links: [{ to: '/speed-tiers', label: 'Abrir o Speed tiers' }, { to: '/pokedex', label: 'Abrir um Pokémon na Pokédex' }],
                },
                {
                    heading: 'O que acontece quando dois Pokémon têm exatamente a mesma velocidade?',
                    paragraphs: [
                        'Quando dois Pokémon usam golpes de mesma prioridade e têm exatamente o mesmo número final de Speed, o jogo decide quem age primeiro num sorteio de 50/50 a cada turno — o famoso speed tie. O Speed tiers agrupa na mesma linha todos os Pokémon que empatam naquele valor.',
                        'Ter apenas 1 ponto a mais de velocidade elimina o sorteio e garante agir antes, por isso os jogadores conferem o número exato da ameaça que querem ultrapassar.',
                    ],
                    links: [{ to: '/meta', label: 'Ver as principais ameaças no Meta' }],
                },
                {
                    heading: 'Como equilibrar EVs de velocidade com resistência e dano?',
                    paragraphs: [
                        'Cada Pokémon tem 508 EVs úteis para distribuir entre os seis atributos (até 252 em um único atributo). Em vez de colocar sempre 252 EVs em Speed, muitos jogadores de VGC colocam só o suficiente para passar um alvo específico por 1 ponto e guardam o resto para HP, Defesa ou Ataque.',
                        'Use o Speed tiers para achar o número que precisa superar e depois abra a calculadora de dano para investir os EVs restantes em sobrevivência ou poder de fogo.',
                    ],
                    links: [{ to: '/damage-calculator', label: 'Abrir a calculadora de dano' }, { to: '/builder', label: 'Abrir o montador de times' }],
                },
            ],
            faq: [
                { q: 'Quais naturezas aumentam a velocidade (Speed)?', a: 'Timid (+Speed, -Ataque), Jolly (+Speed, -Ataque Especial), Hasty (+Speed, -Defesa) e Naive (+Speed, -Defesa Especial) aumentam a velocidade em 10%.' },
                { q: 'Quanto o Choice Scarf aumenta a velocidade?', a: 'O Choice Scarf multiplica a velocidade do usuário por 1,5× (arredondado para baixo), mas trava o Pokémon no primeiro golpe que ele escolher até sair de campo.' },
                { q: 'Como conferir a velocidade sob Tailwind?', a: 'Tailwind dobra a velocidade do seu lado por 4 turnos. Pegue a velocidade do Pokémon no nível 50 no Speed tiers e multiplique por 2 para ver quem ele ultrapassa com Tailwind ativo.' },
            ],
        },
    },

    'pokemon-damage-calculator-guide': {
        en: {
            lede: 'A damage calculator tells you before a match whether your attack is a guaranteed knockout or if your Pokémon survives a rival\'s strongest hit. Here is how to read the numbers and tune your sets.',
            sections: [
                {
                    heading: 'Why does a Pokémon attack have 16 different damage numbers?',
                    paragraphs: [
                        'After the game calculates a move\'s base damage from level, stats, move power and modifiers, it multiplies the result by a random roll from 85% to 100% in 1% steps — 16 possible outcomes in total.',
                        'When the lowest of those 16 rolls is at least 100% of the defender\'s HP, the move is a guaranteed OHKO (one-hit knockout). When only some of the 16 rolls reach 100%, the calculator shows the exact percentage chance of getting the knockout.',
                    ],
                    links: [{ to: '/damage-calculator', label: 'Open the damage calculator' }],
                },
                {
                    heading: 'Which modifiers change the damage calculation the most?',
                    paragraphs: [
                        'Type effectiveness (2× or 4×), STAB (1.5×, or 2× when Terastallized into an original type), weather (1.5× for Water in Rain or Fire in Sun), terrain and held items such as Choice Band, Choice Specs or Life Orb stack multiplicatively.',
                        'In double battles (VGC), moves that hit more than one target — such as Heat Wave, Dazzling Gleam, Rock Slide or Earthquake — deal 0.75× damage to each target instead of full single-target power.',
                    ],
                    links: [{ to: '/damage-calculator', label: 'Test items and Tera in the calculator' }, { to: '/types', label: 'Check the type chart' }],
                },
                {
                    heading: 'How do you tune defensive EVs to survive a specific attack?',
                    steps: [
                        'Pick the opposing threat as the attacker and give it the item, nature, EVs and Tera type it runs most in Meta & usage.',
                        'Pick your Pokémon as the defender and select the move you want to survive.',
                        'Increase HP EVs first, then Defense or Special Defense EVs, until the maximum roll stays under 100% of your HP.',
                        'Copy the final EV spread into your team in the builder.',
                    ],
                    links: [{ to: '/meta', label: 'Check common builds in Meta' }, { to: '/builder', label: 'Open the team builder' }],
                },
                {
                    heading: 'How do you check both sides of a matchup?',
                    paragraphs: [
                        'Surviving an attack only helps if your Pokémon can answer back. Swap or check the reverse calculation to confirm whether your Pokémon knocks the threat out in one or two hits, and pair that with Speed tiers to know who moves first.',
                    ],
                    links: [{ to: '/speed-tiers', label: 'Compare speeds in Speed tiers' }],
                },
            ],
            faq: [
                { q: 'What do OHKO and 2HKO mean in the damage calculator?', a: 'OHKO means One-Hit Knockout (defeating the target from full HP in one attack), and 2HKO means Two-Hit Knockout (defeating it across two turns).' },
                { q: 'Should I put EVs into HP or Defense first?', a: 'At level 50, investing in HP usually improves overall bulk against both physical and special attacks first, unless the Pokémon already has a much higher base HP than its defenses.' },
                { q: 'Does the calculator work for both VGC level 50 and Smogon level 100?', a: 'Yes. You can test both VGC (level 50) and Smogon formats with custom EVs, natures, items, abilities and Tera types.' },
            ],
        },
        pt: {
            lede: 'Uma calculadora de dano mostra antes da partida se o seu golpe garante o nocaute ou se o seu Pokémon sobrevive ao ataque mais forte do rival. Veja como ler os números e ajustar os seus sets.',
            sections: [
                {
                    heading: 'Por que um golpe Pokémon tem 16 valores diferentes de dano?',
                    paragraphs: [
                        'Depois que o jogo calcula o dano base do golpe com nível, atributos, poder do golpe e modificadores, ele multiplica o resultado por uma rolagem aleatória de 85% a 100%, de 1% em 1% — são 16 resultados possíveis no total.',
                        'Quando até a menor das 16 rolagens tira 100% ou mais do HP do defensor, o golpe é um OHKO garantido (nocaute em um golpe). Quando só parte das 16 rolagens chega a 100%, a calculadora mostra a chance exata de conseguir o nocaute.',
                    ],
                    links: [{ to: '/damage-calculator', label: 'Abrir a calculadora de dano' }],
                },
                {
                    heading: 'Quais modificadores mais mudam o cálculo de dano?',
                    paragraphs: [
                        'Vantagem de tipo (2× ou 4×), STAB (1,5×, ou 2× ao Terastalizar em um dos tipos originais), clima (1,5× para Água na chuva ou Fogo no sol), terreno e itens como Choice Band, Choice Specs ou Life Orb se multiplicam entre si.',
                        'Em batalhas em dupla (VGC), golpes que acertam mais de um alvo — como Heat Wave, Dazzling Gleam, Rock Slide ou Earthquake — causam 0,75× de dano em cada alvo em vez do poder total de alvo único.',
                    ],
                    links: [{ to: '/damage-calculator', label: 'Testar itens e Tera na calculadora' }, { to: '/types', label: 'Conferir a tabela de tipos' }],
                },
                {
                    heading: 'Como ajustar os EVs defensivos para sobreviver a um ataque específico?',
                    steps: [
                        'Coloque a ameaça adversária como atacante com o item, a natureza, os EVs e o tipo Tera que ela mais usa no Meta e uso.',
                        'Coloque o seu Pokémon como defensor e escolha o golpe a que você quer sobreviver.',
                        'Aumente primeiro os EVs de HP e depois os de Defesa ou Defesa Especial até que a maior rolagem fique abaixo de 100% do seu HP.',
                        'Copie a distribuição final de EVs para o seu time no montador.',
                    ],
                    links: [{ to: '/meta', label: 'Ver as builds mais usadas no Meta' }, { to: '/builder', label: 'Abrir o montador de times' }],
                },
                {
                    heading: 'Como conferir os dois lados de um confronto?',
                    paragraphs: [
                        'Sobreviver a um golpe só resolve se o seu Pokémon conseguir responder à altura. Confira o cálculo inverso para ver se você derruba a ameaça em um ou dois golpes, e combine isso com o Speed tiers para saber quem age primeiro.',
                    ],
                    links: [{ to: '/speed-tiers', label: 'Comparar velocidades no Speed tiers' }],
                },
            ],
            faq: [
                { q: 'O que significam OHKO e 2HKO na calculadora de dano?', a: 'OHKO significa One-Hit Knockout (derrubar o alvo com a vida cheia em um único ataque), e 2HKO significa Two-Hit Knockout (derrubar em dois turnos).' },
                { q: 'Vale mais a pena colocar EVs em HP ou em Defesa primeiro?', a: 'No nível 50, investir em HP costuma render mais resistência geral contra ataques físicos e especiais primeiro, a menos que o Pokémon já tenha o HP base muito maior que as defesas.' },
                { q: 'A calculadora funciona tanto para VGC nível 50 quanto para Smogon nível 100?', a: 'Sim. Você pode testar formatos de VGC (nível 50) e do Smogon ajustando EVs, naturezas, itens, habilidades e tipos Tera.' },
            ],
        },
    },

    'daily-pokemon-games': {
        en: {
            lede: 'Alongside the team builder and competitive tools, PokemonBuilder has four free Pokémon games that reset every day in your browser: a battle against Champion Cynthia, a daily Pokémon guessing puzzle, a naming quiz and a tier list maker.',
            sections: [
                {
                    heading: 'How does the daily Champion Challenge work?',
                    paragraphs: [
                        'In the Champion Challenge you play a single battle in a Nintendo DS-style arena against Champion Cynthia (or Rival Blue). Every day at midnight a new Champion team is drawn, along with a ready-to-play Team of the day you can borrow if you have not built your own yet.',
                        'You get one official attempt per Champion per day for the daily ranking and your win streak, and you can share a replay card or comic strip of your battle with friends.',
                    ],
                    links: [{ to: '/challenge', label: 'Play the Champion Challenge' }, { to: '/games', label: 'Open Today\'s games' }],
                },
                {
                    heading: 'How do you play PokéPuzzle, the daily Pokémon guessing game?',
                    paragraphs: [
                        'PokéPuzzle is a Wordle-style daily Pokémon game where you guess the secret Pokémon of the day. Each guess reveals clues comparing your pick against the answer: generation, primary and secondary types, height, weight and base stats, with arrows showing whether the answer is higher or lower.',
                        'When you finish, you can share your spoiler-free result grid as a link, an image or a post in the community diary.',
                    ],
                    links: [{ to: '/pokepuzzle', label: 'Play today\'s PokéPuzzle' }],
                },
                {
                    heading: 'What are the two modes in the Pokémon Quiz?',
                    paragraphs: [
                        'The Pokémon Quiz tests how many Pokémon you can name from memory before the timer runs out. You can play by Generation — naming as many Pokémon from Kanto through Paldea as you can — or play the daily Category challenge, where every valid answer shares an official trait, type, ability or group.',
                    ],
                    links: [{ to: '/quiz', label: 'Play the Pokémon Quiz' }],
                },
                {
                    heading: 'How do you make and share a Pokémon tier list?',
                    paragraphs: [
                        'The Tier List maker lets you rank curated pools — such as all starters, box legendaries, pseudo-legendaries, Eeveelutions or your favourite Pokémon of every type and generation — into S, A, B, C and D tiers, then export a clean image or share link to compare with friends.',
                    ],
                    links: [{ to: '/tier-list', label: 'Open the Tier List maker' }, { to: '/feed', label: 'See daily results in the Community' }],
                },
            ],
            faq: [
                { q: 'Are the daily Pokémon games free to play?', a: 'Yes. All four games — the Champion Challenge, PokéPuzzle, the Pokémon Quiz and the Tier List maker — are 100% free in your browser on phone or desktop, with no download required.' },
                { q: 'Is the daily Pokémon the same for everyone?', a: 'Yes. Every player gets the same daily PokéPuzzle answer, the same Champion rosters and the same daily quiz category each day, so you can compare scores fairly.' },
                { q: 'How do I keep my daily streak across devices?', a: 'Your streak and today\'s completed games are saved on your device automatically, and signing in with a free account syncs them across your phone and computer.' },
            ],
        },
        pt: {
            lede: 'Além do montador de times e das ferramentas competitivas, o PokemonBuilder tem quatro jogos de Pokémon grátis que renovam todo dia no navegador: a batalha contra a Campeã Cynthia, o puzzle de adivinhar o Pokémon do dia, o quiz de memória e o criador de tier list.',
            sections: [
                {
                    heading: 'Como funciona o Desafio da Campeã diário?',
                    paragraphs: [
                        'No Desafio da Campeã você joga uma batalha estilo Nintendo DS contra a Campeã Cynthia (ou o Rival Blue). Todo dia à meia-noite entra um time novo da Campeã, junto com um Time do dia pronto que você pode pegar emprestado se ainda não tiver montado o seu.',
                        'Você tem uma tentativa oficial por Campeão por dia valendo para o ranking diário e para a sua sequência de vitórias, e pode compartilhar o card ou a tirinha da partida com os amigos.',
                    ],
                    links: [{ to: '/challenge', label: 'Jogar o Desafio da Campeã' }, { to: '/games', label: 'Abrir os Jogos do dia' }],
                },
                {
                    heading: 'Como jogar o PokéPuzzle, o jogo de adivinhar o Pokémon do dia?',
                    paragraphs: [
                        'O PokéPuzzle é um jogo diário no estilo Wordle e Termo em que você descobre o Pokémon secreto do dia. Cada palpite revela pistas comparando o seu chute com a resposta: geração, tipos, altura, peso e status base, com setas indicando se o Pokémon do dia tem valores maiores ou menores.',
                        'Ao terminar, você pode compartilhar o resultado sem dar spoiler por link, imagem ou direto no Diário do dia da comunidade.',
                    ],
                    links: [{ to: '/pokepuzzle', label: 'Jogar o PokéPuzzle de hoje' }],
                },
                {
                    heading: 'Quais são os dois modos do Quiz Pokémon?',
                    paragraphs: [
                        'O Quiz Pokémon testa quantos Pokémon você consegue lembrar antes do tempo acabar. Você pode jogar por Geração — dizendo o máximo de Pokémon de Kanto até Paldea — ou jogar o desafio diário de Categorias, em que todas as respostas válidas compartilham uma característica oficial, tipo ou habilidade.',
                    ],
                    links: [{ to: '/quiz', label: 'Jogar o Quiz Pokémon' }],
                },
                {
                    heading: 'Como montar e compartilhar uma tier list de Pokémon?',
                    paragraphs: [
                        'O criador de Tier List permite ranquear listas prontas — como todos os iniciais, lendários de capa, pseudo-lendários, evoluções do Eevee ou o seu Pokémon favorito de cada tipo e geração — nas faixas S, A, B, C e D, e exportar como imagem ou link para comparar com os amigos.',
                    ],
                    links: [{ to: '/tier-list', label: 'Abrir o criador de Tier List' }, { to: '/feed', label: 'Ver resultados na Comunidade' }],
                },
            ],
            faq: [
                { q: 'Os jogos diários de Pokémon são grátis?', a: 'Sim. Todos os quatro jogos — Desafio da Campeã, PokéPuzzle, Quiz Pokémon e Tier List — são 100% grátis no navegador do celular ou computador, sem precisar baixar nada.' },
                { q: 'O Pokémon do dia é o mesmo para todo mundo?', a: 'Sim. Todos os jogadores enfrentam o mesmo Pokémon do dia no PokéPuzzle, os mesmos times de Campeã e a mesma categoria diária do quiz, permitindo comparar os resultados.' },
                { q: 'Como manter a minha sequência em mais de um aparelho?', a: 'A sua sequência e os jogos feitos no dia ficam salvos automaticamente no aparelho e, ao entrar com uma conta grátis, sincronizam entre o celular e o computador.' },
            ],
        },
    },
};

/** One guide's text in one language (English when the language is missing), or null. */
export function guideContent(slug, language) {
    const guide = GUIDES[slug];
    if (!guide) return null;
    return guide[language] || guide.en;
}
