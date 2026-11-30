// Texto dos guias de "como fazer" do Organizador. Depois de editar, rode: node site/gerar-guias.mjs
// Cada guia responde a uma busca real. Linhas de seção que começam com "$ " viram comando com botão Copiar;
// as que começam com "<" entram como HTML; o resto vira parágrafo.

export const HOJE = '2026-11-30';

const k = t => `<kbd>${t}</kbd>`;
const ABRIR = `No Finder, clique com o botão direito em um dos arquivos selecionados e escolha ${k('Ações Rápidas')} e depois ${k('Organizar…')}.`;
const CONFIRMAR = `Clique em ${k('Organizar')}. Se não gostar do resultado, ${k('Desfazer')} (ou ⌘Z) devolve tudo para onde estava.`;

export const guias = [
  {
    slug: 'organizar-pasta-downloads-no-mac',
    cor: '#3A8773',
    curto: 'Organizar a pasta Downloads',
    titulo: 'Como organizar a pasta Downloads no Mac sem perder nada | Organizador',
    descricao: 'Separe a pasta Downloads do Mac em pastas por assunto (boletos, comprovantes, notas fiscais, WhatsApp, prints) com o botão direito do Finder. Você confere antes e pode desfazer. Grátis.',
    h1: 'Como organizar a pasta Downloads no Mac',
    resposta: `Abra a Downloads no Finder, selecione tudo (⌘A), clique com o botão direito e escolha ${k('Ações Rápidas')} › ${k('Organizar…')}. O Organizador, que é grátis, propõe pastas por assunto, como boletos, comprovantes, notas fiscais, WhatsApp, prints e imagens. Nada sai do lugar antes de você conferir, e dá para desfazer.`,
    passos: [
      'Instale o Organizador com o comando do fim desta página. Ele liga a opção Organizar… no menu do Finder.',
      'Abra a pasta Downloads no Finder (⌥⌘L) e selecione tudo com ⌘A. Pastas no meio da seleção ficam como estão.',
      `${ABRIR} Outro caminho: abra o app Organizador e clique em ${k('Organizar a pasta Downloads')}.`,
      `Na tela ${k('Veja como vai ficar')}, confira os grupos. Dá para arrastar um arquivo para outro grupo, renomear a pasta de um grupo, desmarcar arquivos e ignorar um grupo inteiro.`,
      CONFIRMAR,
    ],
    secoes: [
      {
        titulo: 'Por que a Downloads vira bagunça',
        texto: [
          'Tudo o que você baixa cai no mesmo lugar, e quase sempre com um nome que não diz nada: <code>Fatura (1).pdf</code>, <code>download (3).pdf</code>, <code>WhatsApp Image 2026-11-20 at 10.15.22.jpeg</code>. Depois de alguns meses, achar um boleto vira caça ao tesouro.',
          'Por isso o Organizador não olha só a extensão. Ele lê o texto dos PDFs para reconhecer boleto, fatura, extrato e nota fiscal, vê de qual app ou site o arquivo veio, e troca nomes genéricos por nomes que dizem o que o arquivo é, como <code>Fatura Cartão - Mercado Pago - venc. 2026-08-10.pdf</code>. Nome que você mesmo escreveu não é tocado.',
        ],
      },
      {
        titulo: 'Sem instalar nada: agrupe a vista do Finder',
        texto: [
          `O próprio Finder consegue separar a vista por tipo. Com a Downloads aberta, escolha ${k('Visualizar')} › ${k('Usar Grupos')} (⌃⌘0) e depois ${k('Visualizar')} › ${k('Agrupar Por')} › ${k('Tipo')}. PDFs, imagens e vídeos aparecem em blocos.`,
          'É útil para olhar, mas só muda a exibição: nenhum arquivo sai do lugar, e todos os PDFs continuam juntos, sejam boletos, manuais ou contratos.',
        ],
      },
      {
        titulo: 'Um hábito que mantém a pasta em ordem',
        texto: [
          'Organize uma vez por mês, de preferência perto do vencimento das contas. Os boletos já caem numa subpasta por mês de vencimento, como <code>Financeiro/Boletos/2026-11</code>, e o que sobra na Downloads passa a ser só o que você baixou nos últimos dias.',
        ],
      },
    ],
    perguntas: [
      ['O Organizador apaga algum arquivo?', 'Não. Ele só move e renomeia, e só depois que você confirma. Duplicados e instaladores aparecem numa área separada e desmarcada; o que você marcar vai para a Lixeira do Mac, de onde ainda dá para recuperar.'],
      ['Meus arquivos são enviados para a internet?', 'Não. O Organizador não acessa a internet. A leitura dos PDFs acontece no seu Mac, e o código é aberto para quem quiser conferir.'],
      ['Funciona em outras pastas, como a Mesa ou Documentos?', 'Funciona. Ele organiza qualquer seleção de arquivos. Se você selecionar uma única pasta, ele organiza os arquivos soltos dentro dela, e as subpastas ficam como estão.'],
      ['Ele organiza a Downloads sozinho, em segundo plano?', 'Ainda não. Nesta versão ele só age quando você pede, e sempre mostra a proposta antes.'],
    ],
  },
  {
    slug: 'encontrar-arquivos-duplicados-no-mac',
    cor: '#f7695a',
    curto: 'Arquivos duplicados',
    titulo: 'Como encontrar e apagar arquivos duplicados no Mac | Organizador',
    descricao: 'O macOS não tem busca de arquivos duplicados fora do app Fotos. Veja como achar cópias idênticas na Downloads com o Organizador (grátis) ou com um comando no Terminal.',
    h1: 'Como encontrar arquivos duplicados no Mac',
    resposta: `O macOS não tem uma busca de duplicados para arquivos comuns: o app Fotos tem, mas só para fotos. Com o Organizador, selecione os arquivos e use ${k('Ações Rápidas')} › ${k('Organizar…')}. As cópias idênticas aparecem em ${k('Dá para jogar fora?')}, desmarcadas, e uma cópia de cada sempre fica. Ele compara o conteúdo, não o nome.`,
    passos: [
      'Instale o Organizador com o comando do fim desta página.',
      'No Finder, selecione os arquivos onde quer procurar cópias, por exemplo tudo da Downloads com ⌘A.',
      ABRIR,
      `Role até ${k('Dá para jogar fora?')}. Os duplicados vêm desmarcados: marque os que quer descartar.`,
      `${CONFIRMAR} O que você marcou vai para a Lixeira, não é apagado de vez.`,
    ],
    secoes: [
      {
        titulo: 'Por que nome parecido não quer dizer cópia',
        texto: [
          'Quando você baixa o mesmo arquivo duas vezes, o navegador põe um número no nome, como <code>Fatura (1).pdf</code>. Mas a fatura deste mês e a do mês passado podem ter exatamente o mesmo nome e ser arquivos diferentes. E uma cópia pode estar com um nome totalmente outro.',
          'O jeito seguro é comparar o conteúdo, byte a byte. É o que o Organizador faz, e é o que o comando abaixo faz também.',
        ],
      },
      {
        titulo: 'Pelo Terminal, sem instalar nada',
        texto: [
          'Este comando lista as cópias extras que estão soltas na Downloads. A primeira de cada grupo de arquivos iguais fica fora da lista, então tudo o que aparece já tem outra cópia:',
          "$ cd ~/Downloads && find . -maxdepth 1 -type f -exec shasum {} + | sort | awk 'visto[$1]++'",
          'Ele só lista, não apaga nada. O <code>shasum</code> calcula uma impressão digital do conteúdo de cada arquivo; arquivos com a mesma impressão são iguais. Em pastas com muitos vídeos grandes, pode levar alguns minutos.',
        ],
      },
      {
        titulo: 'E as fotos repetidas?',
        texto: [
          `Para fotos que já estão no app Fotos, use o próprio Fotos: do macOS 13 em diante, a barra lateral tem o álbum ${k('Duplicados')}, em Utilitários, com um botão para juntar as cópias.`,
        ],
      },
    ],
    perguntas: [
      ['O Organizador procura duplicados no Mac inteiro?', 'Não. Ele compara só os arquivos que você selecionou. Para limpar a Downloads, selecione tudo dentro dela.'],
      ['Ele apaga as cópias sozinho?', 'Não. Os duplicados aparecem desmarcados. Só vai para a Lixeira o que você marcar, e uma cópia de cada sempre fica.'],
      ['Dá para recuperar uma cópia que eu joguei fora?', 'Dá. Ela vai para a Lixeira do Mac, e o Desfazer do Organizador também traz de volta, mesmo mais tarde, pela lista Organizações recentes do app.'],
      ['Dois arquivos com o mesmo nome em pastas diferentes são duplicados?', 'Só se o conteúdo for idêntico. Nome igual não basta, e nome diferente não impede que sejam cópias.'],
    ],
  },
  {
    slug: 'organizar-boletos-e-comprovantes-no-mac',
    cor: '#f0a400',
    curto: 'Boletos, comprovantes e notas fiscais',
    titulo: 'Como organizar boletos, comprovantes e notas fiscais no Mac | Organizador',
    descricao: 'Separe boletos por mês de vencimento, comprovantes, faturas, extratos e notas fiscais em pastas no Mac. O Organizador lê o texto dos PDFs no seu computador, sem upload. Grátis.',
    h1: 'Como organizar boletos, comprovantes e notas fiscais no Mac',
    resposta: `Selecione os PDFs no Finder e use ${k('Ações Rápidas')} › ${k('Organizar…')}. O Organizador lê o texto de cada PDF no seu Mac: boleto com linha digitável válida vai para Financeiro/Boletos, numa pasta por mês de vencimento; nota fiscal com chave de acesso válida vai para Notas fiscais; comprovantes, faturas e extratos ganham pastas próprias.`,
    passos: [
      'Instale o Organizador com o comando do fim desta página.',
      'No Finder, selecione os PDFs, ou a Downloads inteira com ⌘A. Ele também reconhece o XML da nota fiscal.',
      ABRIR,
      'Confira a proposta. Faturas e boletos de nome genérico aparecem com o nome novo, com o de antes embaixo. O lápis ao lado de cada arquivo deixa escrever outro nome.',
      CONFIRMAR,
    ],
    secoes: [
      {
        titulo: 'Como as pastas ficam',
        texto: [
          'As pastas são criadas ali mesmo, onde os arquivos estão (dá para escolher outro lugar antes de confirmar):',
          '<pre class="arvore" aria-label="Exemplo de pastas criadas">Financeiro/\n  Boletos/\n    2026-10/\n    2026-11/\n  Comprovantes/\n  Extratos/\n  Faturas/\nNotas fiscais/</pre>',
          'E os nomes ficam legíveis: <code>Fatura (1).pdf</code> vira <code>Fatura Luz - Ampla Energia - venc. 2026-09-10.pdf</code>, e <code>NFSe_696420_15.pdf</code> vira <code>Nota fiscal 15 - Acme - 2026-07-31.pdf</code>. O tipo de conta, a empresa, o número e as datas saem do texto do próprio PDF.',
        ],
      },
      {
        titulo: 'Como ele sabe que é boleto',
        texto: [
          'Ele procura a linha digitável no texto do PDF e confere os dígitos verificadores, para que um número comprido qualquer não vire boleto. Contas de luz, água e internet com código de barras de concessionária também entram. Na nota fiscal é igual: a chave de acesso de 44 dígitos precisa ser válida. NFS-e e DANFE também são reconhecidas pelo nome ou pelo texto.',
          'Comprovantes são reconhecidos pelo nome ou por terem sido baixados do site de um banco. PDF escaneado, que é só imagem e não tem texto, é agrupado pelo tipo e mantém o nome.',
        ],
      },
      {
        titulo: 'Fatura com senha',
        texto: [
          'Muita fatura de cartão chega protegida, e sem a senha não dá para ler nada. A janela avisa quantos PDFs estão assim e tem um campo para a senha, que costuma ser o começo do CPF. Ela fica só na memória enquanto a janela está aberta e não é gravada em lugar nenhum.',
          'Se quiser, marque Salvar sem senha: cada PDF que abriu vira uma cópia sem proteção, e o original vai para a Lixeira. O Desfazer traz o original de volta.',
        ],
      },
      {
        titulo: 'Sem instalar nada: uma Pasta Inteligente',
        texto: [
          `O Finder busca dentro do texto dos PDFs. Abra a Downloads, digite <code>linha digitável</code> ou <code>vencimento</code> no campo de busca e escolha ${k('Downloads')} em vez de ${k('Este Mac')}. Depois, clique em ${k('Salvar')}, à direita, embaixo do campo de busca: a busca vira uma Pasta Inteligente na barra lateral.`,
          'Ela não move nem renomeia nada, e mistura boleto pago com boleto a pagar, mas já ajuda a achar o que você procura.',
        ],
      },
    ],
    perguntas: [
      ['Meus boletos e notas são enviados para algum lugar?', 'Não. O Organizador não acessa a internet. Toda a leitura acontece no seu Mac.'],
      ['Ele separa boleto pago de boleto a pagar?', 'Não. Ele separa pelo mês de vencimento, que vem impresso no boleto. Se quiser, crie uma pasta Pagos dentro de cada mês.'],
      ['A senha do PDF fica guardada?', 'Não. Ela é usada na hora para abrir os arquivos protegidos e some quando a janela fecha.'],
      ['Posso mudar o nome das pastas?', 'Pode. Na proposta, clique no nome de um grupo para renomear a pasta. Para mudar de vez, as regras ficam num arquivo JSON que você pode copiar e editar.'],
    ],
  },
  {
    slug: 'organizar-prints-no-mac',
    cor: '#9673f2',
    curto: 'Organizar os prints',
    titulo: 'Como organizar os prints (capturas de tela) no Mac | Organizador',
    descricao: 'Mude a pasta onde o Mac salva as capturas de tela com ⌘⇧5 ou pelo Terminal, e junte os prints que já estão espalhados numa pasta Prints, com nomes curtos. Grátis.',
    h1: 'Como organizar os prints (capturas de tela) no Mac',
    resposta: `O Mac salva os prints na Mesa, com nomes como <code>Captura de Tela 2026-11-28 às 14.32.10.png</code>. Para mudar o lugar, aperte ⌘⇧5, abra ${k('Opções')} e escolha outra pasta em ${k('Salvar em')}. Para arrumar os que já existem, selecione e use ${k('Ações Rápidas')} › ${k('Organizar…')}: eles vão para a pasta Prints com nomes como <code>Print 2026-11-28 14h32.png</code>.`,
    passos: [
      'Instale o Organizador com o comando do fim desta página.',
      'Selecione os prints na Mesa ou na Downloads. Pode selecionar tudo: o resto dos arquivos vai para os grupos de cada um.',
      ABRIR,
      'Confira a proposta: capturas e gravações de tela do macOS, e de apps como o Shottr, ficam no grupo Prints, com o nome novo e o de antes embaixo.',
      CONFIRMAR,
    ],
    secoes: [
      {
        titulo: 'Mudar a pasta dos prints pelo ⌘⇧5',
        texto: [
          `Aperte ⌘⇧5 para abrir a barra de captura. Em ${k('Opções')}, a lista ${k('Salvar em')} tem Mesa, Documentos, Área de Transferência e outros apps, e no fim uma opção para escolher qualquer pasta. A escolha vale para todos os prints seguintes, inclusive os feitos com ⌘⇧3 e ⌘⇧4.`,
          'Dica: somando a tecla Control (⌃⌘⇧4), o print vai direto para a área de transferência, sem criar arquivo. Bom para colar numa conversa e não deixar sobra na Mesa.',
        ],
      },
      {
        titulo: 'Mudar pelo Terminal',
        texto: [
          'Este comando cria a pasta Prints dentro de Imagens e manda os próximos prints para ela:',
          '$ mkdir -p ~/Pictures/Prints && defaults write com.apple.screencapture location ~/Pictures/Prints && killall SystemUIServer',
          'No Finder, <code>~/Pictures</code> aparece como Imagens. Para voltar a salvar na Mesa:',
          '$ defaults delete com.apple.screencapture location && killall SystemUIServer',
        ],
      },
    ],
    perguntas: [
      ['As gravações de tela também vão para Prints?', 'Vão. O Organizador reconhece capturas e gravações de tela do macOS e de apps como o Shottr.'],
      ['Por que trocar o nome dos prints?', 'O nome padrão é longo e repete "Captura de Tela" em todos. O nome curto, com data e hora, fica mais fácil de ler numa lista. Se preferir o antigo, dá para manter na proposta, e o Desfazer devolve o nome original.'],
      ['Mudar a pasta dos prints mexe nos que já existem?', 'Não. A nova pasta vale só para os próximos. Os antigos continuam onde estão até você movê-los.'],
      ['Dá para deixar os prints na Mesa e só limpar de vez em quando?', 'Dá. Selecione o que está na Mesa e use Organizar… sempre que ela encher.'],
    ],
  },
  {
    slug: 'apagar-dmg-depois-de-instalar-no-mac',
    cor: '#cf9a63',
    curto: 'Apagar o .dmg depois de instalar',
    titulo: 'Posso apagar o arquivo .dmg depois de instalar no Mac? | Organizador',
    descricao: 'Pode: o .dmg é só a embalagem do app. Veja como ejetar, conferir se o app está mesmo em Aplicativos e achar os .dmg e .pkg esquecidos na Downloads. Grátis.',
    h1: 'Posso apagar o arquivo .dmg depois de instalar no Mac?',
    resposta: `Pode. O .dmg é só a embalagem em que o app veio; depois que o app está em Aplicativos, ele não é mais usado. Antes de apagar, ejete o disco do instalador na barra lateral do Finder. O mesmo vale para o .pkg. O Organizador acha os .dmg e .pkg de apps que você já tem e sugere mandá-los para a Lixeira, em ${k('Dá para jogar fora?')}.`,
    passos: [
      'Instale o Organizador com o comando do fim desta página.',
      'Abra a Downloads (⌥⌘L) e selecione tudo com ⌘A.',
      ABRIR,
      `Em ${k('Dá para jogar fora?')}, os instaladores de apps que já estão em Aplicativos aparecem desmarcados. Marque os que quer descartar.`,
      `${CONFIRMAR} Os instaladores vão para a Lixeira.`,
    ],
    secoes: [
      {
        titulo: 'Confira se o app está mesmo instalado',
        texto: [
          'Muita gente abre o app direto de dentro do .dmg e nunca arrasta para Aplicativos. Nesse caso o app some quando o .dmg vai embora. Abra a pasta Aplicativos (⇧⌘A) e veja se o app está lá. Se não estiver, abra o .dmg e arraste o app para a pasta Aplicativos antes de apagar.',
        ],
      },
      {
        titulo: 'Ejete antes de apagar',
        texto: [
          'Enquanto o .dmg está aberto, ele aparece como um disco na barra lateral do Finder, em Locais. Clique no botão de ejetar ao lado do nome. Se o Mac disser que o disco está em uso, feche o app que foi aberto de dentro dele e tente de novo.',
        ],
      },
      {
        titulo: 'Achar os instaladores esquecidos pelo Terminal',
        texto: [
          'Este comando lista os .dmg e .pkg soltos na Downloads, com o tamanho de cada um. Ele não apaga nada:',
          "$ find ~/Downloads -maxdepth 1 \\( -name '*.dmg' -o -name '*.pkg' \\) -exec ls -lh {} +",
          'Instaladores costumam ter de dezenas de MB a alguns GB, então limpar meia dúzia já libera espaço.',
        ],
      },
    ],
    perguntas: [
      ['Apagar o .dmg desinstala o app?', 'Não, desde que o app esteja na pasta Aplicativos. O .dmg é só a embalagem.'],
      ['E se eu precisar reinstalar depois?', 'Baixe de novo do site do app. Quase sempre vem uma versão mais nova do que a que estava parada na Downloads.'],
      ['Posso apagar o .pkg também?', 'Pode. O .pkg instala o app e não é usado depois. O Organizador sugere o .pkg quando o app dele já está em Aplicativos.'],
      ['E os arquivos .zip de apps?', 'Depois de descompactar e mover o app para Aplicativos, o .zip também pode ir para a Lixeira.'],
    ],
  },
];
