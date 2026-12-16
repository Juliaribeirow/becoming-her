# 2027.1

*a semester of growth, discipline and becoming.*

Life Dashboard + Mood Board pessoal para 2027.1: uma central para a vida acadêmica, profissional, financeira, doméstica e pessoal, com a estética de revista, Pinterest e scrapbook, em tons de rosa e roxo.

## Como abrir

Abra `index.html` no navegador (duplo clique) ou pelo GitHub Pages. É a aplicação inteira em um arquivo só, gerada por `node tools/build.mjs` a partir do código-fonte (`app.html`, `css/` e `js/`).

Tudo é salvo automaticamente **neste navegador** (localStorage + IndexedDB para as fotos), e continua lá depois de fechar a página. Use **backup** (menu lateral) para baixar um `.json` e restaurar em outro computador ou navegador.

## O que tem

| Área | Para quê |
|---|---|
| **Hoje** (`#inicio`) | O dia de hoje no topo, com a fase da lua: aulas e compromissos do dia, tarefas de hoje e atrasadas, rituais (hábitos) para marcar com um toque. Abaixo, | Tarefas da semana (com atrasadas e pendentes sem data), próximos compromissos e prazos, objetivos principais do semestre, projetos em andamento, hábitos da semana, progresso geral e por área, metas concluídas. Filtros por categoria, prioridade e status. |
| **Estudos** (`#estudos`) | CPA: temas, data da prova, cronograma semanal automático (vira tarefas com prazo), horas de estudo por dia e simulados com gráfico. Faculdade: início das aulas, grade semanal e horários de cada disciplina, que entram no calendário toda semana. |
| **Inspiração** (`#moodboard`) | Capa em colagem, manifesto, objetivos do semestre, 7 capítulos com fotos (ligados ao vivo às categorias), mural de referências, *things I want to experience*, *habits I'm building*, *my non-negotiables*, pequenas conquistas e pensamentos, carta para mim no fim do semestre (pode ser selada). |
| **Minha vida em 2027** (`#vida`) | Todos os objetivos e projetos por categoria, pesquisa, filtros, arquivados, tarefas avulsas, gestão de categorias. |
| **Agenda** (`#agenda`) | Calendário mensal com compromissos, prazos, provas e treinos; painel do dia; tarefas da semana. |
| **Áreas da vida** (`#cat-…`) | Cada categoria tem página própria. As iniciais têm ferramentas específicas: |

- **Universidade** — já com as cadeiras de 2027.1 (Macroeconomia I, Microeconomia I, História do Pensamento Econômico II, Estatística II); disciplinas por período (professor, horários, sala, avaliações com peso e nota, média parcial, atividades pendentes, observações).
- **Carreira & Oportunidades** — meta de fazer a CPA com etapas; acompanhamento de vagas de estágio (empresa, vaga, link, data de inscrição, etapa do processo, observações).
- **Sala de Ações** — projetos por natureza (em andamento, ideias, pesquisas, responsabilidades, entregas, metas), cada um com etapas, tarefas, documentos/links, reuniões e anotações.
- **Saúde & Academia** — calendário de treinos (toque no dia), frequência semanal/mensal e semanas seguidas, divisão de treinos, evolução de cargas com minigráfico, hábitos de autocuidado.
- **Saúde Mental** — descanso, equilíbrio emocional, lidar com frustrações e menos comparação (ligada ao capítulo VII do mood board).
- **Casa & Organização** — ambientes com checklist e lista de compras com valor estimado e total.
- **Finanças Pessoais** — lançamentos (gasto, entrada, investimento) por mês, gastos por categoria, despesas fixas (com "lançar no mês"), total investido, metas de economia com aportes e progresso.
- **Vida Pessoal** — listas (lugares, livros, experiências, amigos, viagens… e novas) e o diário de pequenas conquistas.

Qualquer item (objetivo, projeto, disciplina, vaga, ambiente, meta) tem: nome, descrição, categoria, início e prazo, status (não iniciado, em andamento, concluído, pausado), prioridade, checklist de etapas com prazo próprio, compromissos ligados, anotações, imagens de referência, ☆ objetivo do semestre, arquivar e excluir.

## Google Agenda e Gmail

No menu lateral, **google** abre o passo a passo: você cola um pequeno script em script.google.com (ele roda na sua própria conta), implanta como "App da Web" e cola o endereço no painel. A partir daí, seus eventos aparecem na agenda e em "Próximos compromissos", e os e-mails com estrela aparecem no dashboard. O painel atualiza ao abrir, a cada 10 minutos e quando você volta para a aba. O endereço e a chave ficam só no navegador, nunca no repositório.

## Fotos

As fotos iniciais vêm do Unsplash (licença livre) e carregam quando há internet. Se alguma não carregar, a moldura mostra um esboço a traço. Para usar as suas: passe o mouse (ou toque) em qualquer foto do mood board → **trocar foto**; no mural, **adicionar fotos** ou arraste imagens do computador. As fotos são reduzidas e guardadas no navegador.

## Estrutura

```
index.html          o painel pronto, num arquivo só (gerado)
app.html            código-fonte da página (menu, área principal, modais)
css/styles.css      identidade visual e responsivo
js/util.js          datas, dinheiro, caminhos no estado
js/sketches.js      esboços das molduras e ícones
js/content.js       conteúdo inicial (textos, fotos, categorias, itens)
js/storage.js       salvamento automático, fotos no IndexedDB, backup
js/core.js          estado, rotas, ações, consultas, modais
js/editor.js        editores (item, tarefa, compromisso, categorias, adicionar)
js/views-app.js     dashboard, My Life, agenda, arquivo, busca
js/views-cat.js     páginas de categoria e ferramentas de cada área
js/views-mood.js    mood board
js/main.js          inicialização, backup, arrastar fotos
tools/build.mjs     gera index.html e dist/becoming-her.html (arquivo único)
```

Para mudar o conteúdo inicial, edite `js/content.js` (vale para quem abrir pela primeira vez ou depois de "apagar tudo e recomeçar").
