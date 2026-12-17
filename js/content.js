/* ==========================================================================
   2027.1 · conteúdo inicial
   Tudo aqui é o ponto de partida: textos, listas e fotos podem ser editados
   no próprio painel. As alterações ficam salvas no navegador.
   ========================================================================== */
(function (BH) {
  'use strict';

  // Sem fotos padrão: cada moldura mostra um esboço a lápis e um botão
  // "+ sua foto" até ela colocar as próprias imagens.
  var U = function (id, w) {
    return 'https://images.unsplash.com/' + id + '?auto=format&fit=crop&w=' + (w || 900) + '&q=80';
  };

  BH.DEFAULTS = {
    version: 1,

    // Textos editáveis soltos (frases, títulos, notas manuscritas)
    texts: {
      'cover.eyebrow': 'primeiro semestre · 2027',
      'cover.sub': 'um semestre de crescimento, disciplina e transformação.',
      'cover.note': 'ainda estou me tornando, e isso também é bonito',
      'cover.stamp': '2027.1',
      'cover.marker': 'errare humanum est',
      'cover.sticker': 'o melhor ainda vem',
      'cover.w1': 'ambição',
      'cover.w2': 'liberdade',
      'cover.w3': 'disciplina, com leveza',
      'cover.w4': 'curiosidade',
      'cover.w5': 'mistério',
      'cover.w6': 'meu próprio dinheiro',
      'manifesto.quote': '2027.1 não precisa ser um semestre perfeito. Precisa ser um semestre em que eu perceba o quanto estou evoluindo.',
      'manifesto.note': 'ler isso nos dias difíceis',
      'manifesto.en': 'não é perfeição. é travessia.',
      'goals.kicker': 'o que este semestre guarda',
      'goals.title': 'Objetivos do semestre',
      'goals.note': 'marque ☆ em qualquer item para trazê-lo para cá',
      'wall.kicker': 'referências',
      'wall.title': 'Mural de referências',
      'wall.note': 'imagens que se parecem com quem eu estou virando',
      'exp.kicker': 'o que eu quero viver',
      'exp.title': 'Viver, não só planejar',
      'habits.kicker': 'hábitos em construção',
      'habits.title': 'Pequenos rituais',
      'habits.note': 'constância > motivação',
      'nn.kicker': 'o que é sagrado',
      'nn.title': 'O que não se negocia',
      'journal.kicker': 'conquistas e pensamentos',
      'journal.title': 'Pequenas conquistas',
      'journal.note': 'o instante também conta',
      'letter.kicker': 'para abrir em julho',
      'letter.title': 'Carta para mim, no fim do semestre',
      'letter.greeting': 'Querida eu de julho de 2027,',
      'dash.kicker': 'hoje',
      'dash.marker': 'hoje é seu',
      'dash.sticker': 'você consegue',
      'dash.note': 'o que eu faço hoje constrói quem eu vou ser',
      'life.kicker': 'planos',
      'life.title': 'Tudo o que faz parte dos meus planos',
      'life.note': 'planos mudam — e tudo bem',
      'footer.line': 'te encontro em julho.',
      'marquee': 'constância · coragem · curiosidade · autonomia · leveza · foco na minha trajetória · patrimônio · saúde · amizades · liberdade'
    },

    // Fotos das molduras fixas: src padrão, legenda e o esboço exibido
    // caso a foto não carregue.
    slots: {
      'cover-1': { src: '', caption: 'abraço de fim de tarde', sketch: 'friends' },
      'cover-2': { src: '', caption: 'ler com a luz da tarde', sketch: 'book' },
      'cover-3': { src: '', caption: 'o mar no fim do dia', sketch: 'mountain' },
      'cover-4': { src: '', caption: 'ruas que eu ainda vou conhecer', sketch: 'plane' },
      'cover-5': { src: '', caption: 'café, livro e calma', sketch: 'cup' },

      'uni-1': { src: '', caption: 'estudar junto também conta', sketch: 'book' },
      'uni-2': { src: '', caption: 'anotações à mão', sketch: 'journal' },
      'uni-3': { src: '', caption: 'o campus é meu', sketch: 'columns' },

      'car-1': { src: '', caption: 'ler o mercado', sketch: 'chart' },
      'car-2': { src: '', caption: 'onde quero chegar', sketch: 'building' },
      'car-3': { src: '', caption: 'relatórios & análise', sketch: 'laptop' },

      'fin-1': { src: '', caption: 'finanças em ordem', sketch: 'journal' },
      'fin-2': { src: '', caption: 'juros compostos', sketch: 'sprout' },
      'fin-3': { src: '', caption: 'patrimônio, devagar', sketch: 'coins' },

      'sau-1': { src: '', caption: 'corpo em movimento', sketch: 'dumbbell' },
      'sau-2': { src: '', caption: 'comida de verdade', sketch: 'bowl' },
      'sau-3': { src: '', caption: 'corpo descansado', sketch: 'moon' },

      'casa-1': { src: '', caption: 'um canto com a minha cara', sketch: 'home' },
      'casa-2': { src: '', caption: 'cozinha que funciona', sketch: 'cup' },
      'casa-3': { src: '', caption: 'menos coisas, mais espaço', sketch: 'home' },

      'vid-1': { src: '', caption: 'mesa cheia, coração cheio', sketch: 'friends' },
      'vid-2': { src: '', caption: 'próximos destinos', sketch: 'plane' },
      'vid-3': { src: '', caption: 'as minhas pessoas', sketch: 'friends' },

      'men-1': { src: '', caption: 'um caminho até o mar', sketch: 'mountain' },
      'men-2': { src: '', caption: 'escrever para entender', sketch: 'journal' },
      'men-3': { src: '', caption: 'meu próprio ritmo', sketch: 'leaf' }
    },

    // Capítulos do mood board. Cada um puxa, ao vivo, os itens da categoria ligada.
    areas: [
      { id: 'uni', numeral: 'I', layout: 'a', category: 'c-uni',
        title: 'Universidade', titleItalic: '& Economia', kicker: 'a estudante',
        intention: 'Um semestre de evolução acadêmica: mais segurança, mais autonomia, mais profundidade.',
        quote: 'Ler mais do que rolar a tela.', note: 'monitoria: ensinar também é aprender',
        tags: 'matemática · estatística · pesquisa · escrita', marker: 'curiosa', slots: ['uni-1', 'uni-2', 'uni-3'] },
      { id: 'car', numeral: 'II', layout: 'b', category: 'c-car',
        title: 'Carreira', titleItalic: '& Mercado Financeiro', kicker: 'a analista',
        intention: 'Começar a construir uma trajetória profissional consistente, da qual eu me orgulhe.',
        quote: 'Conhecimento também rende juros compostos.', note: 'renda fixa · renda variável · análise econômica',
        tags: 'currículo · estágio · oportunidades', marker: 'vai dar certo', slots: ['car-1', 'car-2', 'car-3'] },
      { id: 'fin', numeral: 'III', layout: 'c', category: 'c-fin',
        title: 'Independência', titleItalic: 'Financeira', kicker: 'meu próprio dinheiro',
        intention: 'Uma relação mais consciente com o dinheiro: segurança hoje, patrimônio amanhã.',
        quote: 'Liberdade também se constrói com planilha.', note: 'meus planos, com o meu dinheiro',
        tags: 'organizar · investir · decidir melhor', marker: 'livre', slots: ['fin-1', 'fin-2', 'fin-3'] },
      { id: 'sau', numeral: 'IV', layout: 'a', category: 'c-sau',
        title: 'Saúde, Corpo', titleItalic: '& Disciplina', kicker: 'corpo forte, corpo descansado',
        intention: 'Cuidar do corpo como quem cuida de um projeto de longo prazo: com constância e carinho.',
        quote: 'Disciplina também é carinho comigo.', note: 'treino · comida de verdade · dormir cedo',
        tags: 'treino · alimentação · sono · disposição', marker: 'forte', slots: ['sau-1', 'sau-2', 'sau-3'] },
      { id: 'casa', numeral: 'V', layout: 'b', category: 'c-casa',
        title: 'Casa', titleItalic: '& Organização', kicker: 'uma casa que me acolhe',
        intention: 'Um espaço confortável, organizado e bonito, que funcione a meu favor.',
        quote: 'Ordem em casa, calma na cabeça.', note: 'um ambiente de cada vez',
        tags: 'quarto · cozinha · documentos · rotina', marker: 'lar', slots: ['casa-1', 'casa-2', 'casa-3'] },
      { id: 'vid', numeral: 'VI', layout: 'c', category: 'c-vid',
        title: 'Vida Pessoal', titleItalic: '& Independência', kicker: 'uma vida com a minha cara',
        intention: 'Lugares novos, livros, gente querida, descanso. Aproveitar a juventude sem largar os objetivos.',
        quote: 'Ser jovem e, ainda assim, construir.', note: 'dizer sim às experiências',
        tags: 'viagens · livros · amizades · descanso', marker: 'viver!', slots: ['vid-1', 'vid-2', 'vid-3'] },
      { id: 'men', numeral: 'VII', layout: 'a', category: 'c-mente',
        title: 'Saúde Mental', titleItalic: '& Mentalidade', kicker: 'no meu próprio ritmo',
        intention: 'Constância em vez de motivação. Descanso sem culpa. A minha trajetória, no meu ritmo.',
        quote: 'Frustração também é informação.', note: 'menos comparação, mais caminho',
        tags: 'descanso · autoconfiança · inteligência emocional · equilíbrio', marker: 'respira', slots: ['men-1', 'men-2', 'men-3'] }
    ],

    // Listas simples do mood board
    lists: {
      nonneg: [
        'Dormir bem',
        'Me mexer',
        'Estudar com constância',
        'Investir antes de gastar',
        'Tempo com as minhas pessoas',
        'Não me comparar'
      ]
    },

    // Categorias iniciais (editáveis e excluíveis). "module" liga a categoria
    // a uma ferramenta própria; categorias novas são livres.
    categories: [
      { id: 'c-uni', name: 'Universidade', color: 'wine', module: 'university', desc: 'Cadeiras de 2027.1, provas, trabalhos, monitoria e pesquisa.' },
      { id: 'c-car', name: 'Carreira & Oportunidades', color: 'brown', module: 'career', desc: 'Estágio, CPA, currículo e mercado financeiro.' },
      { id: 'c-acoes', name: 'Sala de Ações', color: 'slate', module: 'projects', desc: 'Projetos, entregas, reuniões e metas.' },
      { id: 'c-sau', name: 'Saúde & Academia', color: 'olive', module: 'health', desc: 'Treinos, frequência, sono e alimentação.' },
      { id: 'c-mente', name: 'Saúde Mental', color: 'plum', module: null, desc: 'Descanso, equilíbrio emocional e menos comparação.' },
      { id: 'c-casa', name: 'Casa & Organização', color: 'gold', module: 'home', desc: 'Ambientes, compras da casa e documentos.' },
      { id: 'c-fin', name: 'Finanças Pessoais', color: 'sage', module: 'finance', desc: 'Gastos, investimentos, reserva e metas.' },
      { id: 'c-vid', name: 'Vida Pessoal', color: 'rose', module: 'personal', desc: 'Lugares, livros, experiências e pequenas conquistas.' }
    ],

    // Itens iniciais: só o essencial do que você descreveu. "steps" viram
    // tarefas do item. "since" marca o que entra também em dados já salvos.
    items: [
      { categoryId: 'c-uni', kind: 'course', title: 'Macroeconomia I', since: 3, extra: { period: '2027.1', professor: 'Edilean' }, steps: [] },
      { categoryId: 'c-uni', kind: 'course', title: 'Microeconomia I', since: 3, extra: { period: '2027.1', professor: 'Ignácio Tavares' }, steps: [] },
      { categoryId: 'c-uni', kind: 'course', title: 'História do Pensamento Econômico II', since: 3, notes: '6 horários pela manhã (confirmar dias e horários no SIGAA).', extra: { period: '2027.1', professor: 'Sobel' }, steps: [] },
      { categoryId: 'c-uni', kind: 'course', title: 'Estatística II', since: 3, extra: { period: '2027.1', professor: 'Adriano Paixão' }, steps: [] },
      { categoryId: 'c-uni', kind: 'course', title: 'Perícia Econômica', since: 4, notes: 'Quarta à noite, os 4 horários (no SIGAA: 4N1234).',
        extra: { period: '2027.1', classes: [{ id: 'k-pericia', day: 3, start: '19:00', end: '22:30', room: '', check: true }] }, steps: [] },
      { categoryId: 'c-uni', title: 'Base sólida em Matemática e Estatística', priority: 'high', pinned: true,
        description: 'Construir fundamentos firmes para o resto do curso.', steps: [] },
      { categoryId: 'c-uni', title: 'Monitoria de Cálculo', kind: 'project', priority: 'med', status: 'doing',
        description: 'Continuar crescendo na experiência de monitoria.', steps: [] },
      { categoryId: 'c-uni', title: 'Projetos acadêmicos, extensão e iniciação científica', priority: 'med',
        description: 'Participar de projetos e aproveitar as oportunidades da universidade.', steps: [] },

      { categoryId: 'c-car', title: 'Fazer a CPA', priority: 'high', pinned: true, since: 3,
        description: 'Certificação da ANBIMA para o mercado financeiro.',
        steps: ['Escolher a prova e ver o edital', 'Montar um cronograma de estudo', 'Fazer simulados', 'Agendar a prova'] },
      { categoryId: 'c-car', title: 'Conseguir um estágio', priority: 'high', pinned: true,
        description: 'Começar a construir uma trajetória profissional consistente.',
        steps: ['Atualizar currículo', 'Melhorar LinkedIn', 'Pesquisar empresas', 'Mapear vagas', 'Enviar candidaturas', 'Acompanhar processos seletivos'] },

      { categoryId: 'c-sau', title: 'Constância na academia', priority: 'high', pinned: true,
        description: 'Evoluir fisicamente, com saúde.', steps: [] },
      { categoryId: 'c-sau', title: 'Rotina de sono mais organizada', priority: 'med', description: 'Mais disposição para tudo o resto.', steps: [] },

      { categoryId: 'c-mente', title: 'Equilíbrio entre ambição e descanso', priority: 'high', pinned: true, since: 3,
        description: 'Estudar, treinar e trabalhar sem esquecer de descansar.', steps: [] },
      { categoryId: 'c-mente', title: 'Lidar melhor com frustrações', priority: 'med', since: 3,
        description: 'Frustração também é informação.', steps: [] },
      { categoryId: 'c-mente', title: 'Menos comparação, mais foco na minha trajetória', priority: 'med', since: 3, description: '', steps: [] },

      { categoryId: 'c-casa', title: 'Organizar a casa', priority: 'med', description: 'Um espaço confortável, organizado e bonito.',
        steps: ['Organizar cozinha', 'Comprar utensílios', 'Organizar guarda-roupa', 'Montar espaço de estudos'] },
      { categoryId: 'c-casa', kind: 'room', title: 'Quarto', steps: [] },
      { categoryId: 'c-casa', kind: 'room', title: 'Cozinha', steps: [] },
      { categoryId: 'c-casa', kind: 'room', title: 'Documentos', steps: [] },

      { categoryId: 'c-fin', title: 'Organizar minhas finanças', priority: 'high', pinned: true,
        description: 'Uma relação mais consciente com o dinheiro.', steps: ['Listar despesas fixas', 'Registrar gastos do mês'] },
      { categoryId: 'c-fin', kind: 'saving', title: 'Reserva financeira', priority: 'high', description: 'Defina o valor da meta para acompanhar o progresso.', steps: [] }
    ],

    // Frases que se revezam na tela Hoje (ela adiciona as dela pelo painel)
    quotes: [
      { text: 'errare humanum est', author: 'ditado latino' },
      { text: 'não é perfeição. é travessia.', author: '' },
      { text: 'ainda estou me tornando, e isso também é bonito', author: '' },
      { text: 'o instante também conta', author: '' }
    ],

    habits: [
      'Treinar', 'Dormir no horário', 'Estudar', 'Anotar gastos'
    ],

    personalLists: [
      { name: 'Lugares que quero conhecer', entries: [] },
      { name: 'Livros que quero ler', entries: [] },
      { name: 'Experiências que quero viver', entries: ['Um dia inteiro só para descansar, sem culpa', 'Um programa com as amigas que eu sempre adio'] }
    ],

    // Mural livre (colagem). Você pode adicionar, remover e reordenar.
    wall: [],

    letter: { text: '', sealed: false, sealedAt: null }
  };
})(window.BH = window.BH || {});
