# Organizador para Mac: desenho da v1

Data: 28/11/2026. Origem: o doc "Organizador de Arquivos para Mac — Estrutura da Ideia" e a conversa que o simplificou.

Marcação usada abaixo: **(dono)** é decisão do Luiz; **(proposta)** é escolha minha, que ele pode trocar.

## Intenção

Muita gente tem a pasta Downloads lotada de arquivos de que nem se lembra. O Organizador deixa a pessoa selecionar arquivos no Finder, clicar com o botão direito em **Organizar…** e receber uma proposta de pastas por assunto (Boletos, Comprovantes, WhatsApp, Prints), com o motivo de cada grupo. Ela confere, ajusta, confirma e pode desfazer. **(dono)**

É da mesma família do Converter (`~/Documents/projetos/finder-converter`): grátis, de código aberto, instalado por Homebrew, sem enviar nada para a internet. **(dono)**

## Objetivos da v1

- Entrada pelo botão direito do Finder e pelo app (soltar arquivos ou escolher). **(dono)**
- Proposta por assunto, e não só por extensão, com o motivo visível em cada grupo. **(dono)**
- Nada é movido sem a pessoa ver a prévia e confirmar. **(dono)**
- Tudo pode ser desfeito. Descartes vão para a lixeira, nunca são apagados. **(dono)**
- Instalar com um comando, sem conta de desenvolvedor da Apple e sem dependências. **(dono)**

## Fora da v1

Organização automática da Downloads, editor de regras, "aprender" com os ajustes, modos Por tipo / Por data / Por origem, boletos separados por mês, versão Windows, ícones 3D, miniaturas dos arquivos, leitura de PDF escaneado (OCR), duplicados fora da seleção. **(dono, pelo roteiro do doc e pela simplificação)**

## O que seria fracasso mesmo funcionando

- Mover ou descartar algo que a pessoa não viu na prévia.
- Sobrescrever um arquivo.
- Perder um arquivo que o desfazer não consegue trazer de volta.
- Abrir com aviso de "app não verificado" do macOS.
- Qualquer acesso à rede.

## Restrições

- Sem conta de desenvolvedor da Apple, então nada de app compilado e baixado pronto. O app é montado na máquina de quem instala, com ferramentas que já vêm no macOS. **(dono)**
- macOS 13 ou mais novo, como o Converter.
- Interface em português do Brasil.

## Caminhos considerados

1. **Receita do Converter (escolhido pelo dono).** Script em JavaScript do sistema (JXA, rodado por `osascript`), app montado localmente com `osacompile`, Ação Rápida do Finder, cask no tap. Sem compilar, sem dependências, e o dono já sabe manter. Custo: sem ícones 3D nem miniaturas.
2. **SwiftUI compilado na instalação.** Mantém todo o visual do doc original, mas a instalação demora mais, pode quebrar a cada versão do macOS e vira um projeto bem maior de manter.
3. **Sem janela de proposta, só uma confirmação.** Descartado: sem ver o motivo de cada grupo, ninguém confia em deixar mover.

## Verificado antes de escrever

Uma sonda descartável rodou na máquina do dono (macOS 26, 346 itens na Downloads):

- `NSMetadataItem` lê `kMDItemWhereFroms` em processo: 184 arquivos com origem, 0,3 s no total.
- `PDFDocument` (PDFKit) extrai o texto das duas primeiras páginas: 122 PDFs em 1,9 s, 109 com texto.
- Um `WKWebView` criado pelo JXA carrega HTML e a página devolve mensagens ao script por `window.webkit.messageHandlers`. Dois detalhes: a subclasse do receptor é registrada **sem** declarar o protocolo `WKScriptMessageHandler` (declarar dá "protocol does not exist"), e `loadHTMLString` precisa de um `baseURL` válido, não nulo.

## Como funciona

### Fluxo

1. **Entrada.** A Ação Rápida "Organizar…" aparece para qualquer seleção (`public.item`) e entrega os caminhos ao app com `open -a Organizador`, em vez de rodar o script por conta própria **(proposta)**. Assim existe uma única instância, com ícone no Dock, e os pedidos de permissão do macOS saem em nome do Organizador. Uma segunda chamada com uma análise ou proposta aberta soma os arquivos à proposta atual (mudou na construção: é mais simples e o Finder pode entregar a seleção em levas). O app aberto direto mostra o estado vazio: área para soltar arquivos, botão "Escolher arquivos…" e botão "Organizar a pasta Downloads" **(proposta: é o caso de uso que motivou o projeto)**.
2. **Análise.** A janela abre na hora com "Analisando 38 arquivos…" e progresso.
3. **Proposta.** Resumo no topo ("38 arquivos · 7 grupos · 1,2 GB"); um cartão por grupo com pasta de destino, quantidade, motivo e a lista de arquivos (recolhida, expansível); área de **Atenção** separada, com duplicados e instaladores já usados, cada item com caixa **desmarcada** por padrão; rodapé com o local das pastas e os botões Cancelar e Organizar.
4. **Ajustes.** Arrastar um arquivo de um cartão para outro (e também um menu "Mover para…" no arquivo, para quem não arrasta), renomear a pasta de um grupo, desmarcar arquivos.
5. **Confirmar.** Cria as pastas que faltam e move.
6. **Resultado.** "38 arquivos organizados, 640 MB na lixeira", botão **Desfazer** e ⌘Z, botão "Mostrar no Finder".

### Onde as pastas são criadas

Dentro da pasta onde os arquivos estão ("aqui mesmo"), com opção de escolher outra pasta no rodapé. Se a seleção vier de pastas diferentes, cada arquivo usa a própria pasta. **(proposta; era pergunta em aberto no doc)**

Um arquivo que já está numa pasta com o nome do destino (por exemplo, dentro de `Prints`) fica onde está e aparece como "já está no lugar". **(proposta)**

### Sinais lidos de cada arquivo

| Sinal | Como |
|---|---|
| Nome, extensão, tamanho, datas | `NSURL` / `NSFileManager` |
| Tipo | extensão e `UTType` |
| Origem do download | `kMDItemWhereFroms` via `NSMetadataItem`; usa-se o domínio |
| Captura de tela | `kMDItemIsScreenCapture` |
| Texto do PDF | PDFKit, só as 2 primeiras páginas |
| Duplicado | hash SHA-256, calculado só entre arquivos de mesmo tamanho |
| Instalador já usado | nome do `.dmg`/`.pkg` comparado com os apps em `/Applications` e `~/Applications` |

Sinais baratos primeiro; hash e texto de PDF só quando uma regra precisa.

### Regras padrão

Ficam em `regras.json`, numa lista avaliada em ordem; a primeira que casar decide. Exemplo do doc original **(dono)**:

```json
{
  "id": "boleto",
  "nome": "Boletos",
  "destino": "Financeiro/Boletos",
  "icone": "boleto",
  "motivo": "Contém linha digitável de boleto",
  "quando": {
    "todas": [
      { "extensao": ["pdf"] },
      { "conteudo": { "padrao": "linha_digitavel" } }
    ]
  }
}
```

Condições **(o doc original só lista os nomes; o detalhe é proposta)**:

| Condição | Valor |
|---|---|
| `extensao` | lista de extensões, sem ponto, sem diferenciar maiúsculas |
| `uttype` | lista de tipos; casa se o arquivo conforma a algum (`public.image`) |
| `nome` | `{ "contem": "..." }`, `{ "comeca_com": "..." }` ou `{ "regex": "..." }`, sem diferenciar maiúsculas nem acentos |
| `origem` | lista de domínios; casa o domínio e seus subdomínios |
| `conteudo` | `{ "padrao": "linha_digitavel" }` ou `{ "padrao": "chave_nfe" }`; os padrões são validadores prontos do motor |
| `captura_de_tela` | `true` |
| `duplicado` | `true`; o analisador marca o fato, o motor só lê |
| `instalador_usado` | `true`; idem, e o fato traz o nome do app que casou |
| `tamanho` | `{ "maior_que": bytes }` ou `{ "menor_que": bytes }` |
| `data` | `{ "mais_antigo_que_dias": n }` ou `{ "mais_novo_que_dias": n }` |

`todas` e `qualquer` recebem listas de condições e podem ser aninhadas. `destino` pode ser `"@lixeira"`, que põe o item na área de Atenção. `motivo` é o texto do cartão e aceita `{app}` e `{dominio}`. Na v1 nenhuma regra padrão usa `tamanho` nem `data`; existem para a v1.1.

| # | Regra | Condição | Destino |
|---|---|---|---|
| 1 | Duplicado | mesmo hash de outro arquivo da seleção | Atenção: lixeira |
| 2 | Instalador usado | `.dmg`/`.pkg` com app correspondente instalado | Atenção: lixeira |
| 3 | Boleto | PDF com linha digitável | Financeiro/Boletos |
| 4 | Nota fiscal | PDF ou XML com chave de acesso de NF-e | Notas fiscais |
| 5 | Comprovante | nome contém "comprovante" ou origem em domínio de banco | Financeiro/Comprovantes |
| 6 | WhatsApp | nome começa com "WhatsApp" (Image, Video, Audio, Ptt) ou origem `web.whatsapp.com` | WhatsApp |
| 7 | Print | metadado de captura de tela | Prints |
| 8 | Tipo | extensão ou UTType | Imagens, Vídeos, Áudios, Documentos, Planilhas, Compactados, Instaladores |
| 9 | Resto | nada casou | Outros |

Decisões minhas sobre as regras **(proposta)**:

- **Boleto e NF-e validam os dígitos, não só contam.** Linha digitável: aceita o formato com pontos e espaços e o contíguo de 47 dígitos (48 para contas de concessionária) e confere os dígitos verificadores dos campos. Chave de NF-e: 44 dígitos com código de UF válido, mês de 01 a 12 e dígito verificador (módulo 11). Sem isso, qualquer número longo vira boleto.
- **Duplicados:** fica o arquivo sem sufixo "(1)" ou "cópia"; em empate, o mais antigo. Esse segue pelas regras 3 a 9 normalmente. Os outros são sugeridos para a lixeira. A janela nunca deixa mandar todas as cópias para a lixeira: uma sempre fica.
- **Item de Atenção desmarcado** não é descartado: é tratado como arquivo comum e vai para o grupo que as regras 3 a 9 derem, e a prévia mostra isso.
- **"Organizar a pasta Downloads"** pega só os arquivos soltos no primeiro nível, sem os ocultos. Subpastas não são abertas nem movidas.
- **Instalador usado** é uma heurística por nome. O cartão diz qual app casou ("Parece o instalador do Figma, que já está em Aplicativos").
- **Domínios de banco** vêm de uma lista curta dentro do `regras.json`.
- **Pastas e apps selecionados não são movidos.** Aparecem numa linha "não mexidos". O doc original tratava a pasta como um item; sem regra que diga para onde ela vai, mover seria arbitrário.

### Peças

| Peça | Responsabilidade |
|---|---|
| `motor.js` | JavaScript puro: fatos + regras → proposta. Sem acesso ao sistema, testável sozinho. |
| `analisador.js` | Lê os sinais de cada arquivo e devolve os fatos. |
| `executor.js` | Cria pastas, move, manda para a lixeira, grava o histórico, desfaz. |
| `janela.html` | Toda a interface (análise, proposta, ajustes, resultado), em HTML/CSS/JS dentro de um `WKWebView`. Segue o tema claro/escuro do sistema. |
| `organizar.js` | Ponto de entrada: recebe os caminhos, abre a janela, liga as peças. |
| `regras.json` | Regras padrão. |
| `workflow/Organizar.workflow` | Ação Rápida do Finder. |
| `app/montar.sh`, `install.sh`, `uninstall.sh`, cask | Como no Converter. |

Ícones dos grupos: SVG próprios, simples, embutidos no HTML. Animação: só a transição dos arquivos para a pasta ao confirmar, em CSS, desligada com "reduzir movimento".

### Mover, lixeira e desfazer

- Nunca sobrescreve: se o nome existe no destino, vira "nome 2.ext", e a prévia mostra isso.
- Lixeira por `trashItemAtURL`, guardando o caminho que o sistema devolve para poder restaurar.
- Cada organização vira um registro (origem, destino, data) em `~/Library/Application Support/Organizador/historico.json`.
- Desfazer: no resultado e, depois, pela lista "Organizações recentes" do app. Devolve cada arquivo que ainda está onde o Organizador deixou, mesmo que tenha sido editado. Se o lugar original estiver ocupado, volta como "nome 2.ext". O que foi renomeado, movido ou saiu da lixeira esvaziada é listado como "não encontrado", sem busca. Pastas criadas que ficarem vazias são removidas.
- Log em `~/Library/Logs/Organizador.log`.

### Casos de borda

| Caso | Comportamento |
|---|---|
| Arquivo ainda baixando (`.crdownload`, `.download`, `.part`) | Fora da proposta, com aviso |
| Arquivo do iCloud que não está no Mac | Não lê conteúdo; o tipo decide |
| PDF escaneado, sem texto | Cai na regra de tipo |
| Outro volume ou rede | Funciona; mover vira copiar e apagar, com progresso |
| 500 arquivos ou mais | Análise com progresso, sem travar a janela |
| Sem permissão para a pasta | O macOS pede; se negado, a janela explica como liberar |
| Falha no meio da movimentação | Para, mostra o que foi e o que não foi movido; o que foi movido já está no histórico e pode ser desfeito |

## Como testar

- `motor.js` com testes rodados pelo próprio `osascript`, sem instalar nada: pares de fatos de entrada e grupo esperado.
- Validadores de boleto e NF-e com exemplos sintéticos (dígitos calculados no teste). **Nenhum documento real entra no repositório.**
- Modo sem janela, como o `SEM_JANELA=1` do Converter: imprime a proposta em texto e **não move nada**. É como se confere contra a Downloads de verdade.
- Mover, lixeira e desfazer testados numa pasta temporária.

## Nome e distribuição

Provisórios **(proposta; o nome era pergunta em aberto)**: pasta e repositório `finder-organizer`, app **Organizador**, item do menu **Organizar…**. Cask no mesmo tap do Converter (`~/Documents/projetos/homebrew-tap`), copiando a estrutura do cask dele (`packaging/homebrew-cask/finder-converter.rb`, que já está publicado e funciona), sem `depends_on` de fórmula.

## Deixado para quem constrói

- Como as peças `.js` viram um script só (juntar na montagem ou carregar dos Resources).
- Desenho exato dos cartões e dos ícones SVG.
- Lista inicial de domínios de banco e a tabela de extensões por tipo.
- Como normalizar nomes de instalador para comparar com os apps.
- Como manter a janela responsiva durante a análise (lotes, temporizador).
- Página do projeto e README, no molde do Converter.

## Ordem sugerida

1. Motor, regras e testes.
2. Analisador e modo sem janela, conferidos contra a Downloads.
3. Janela de proposta com dados reais, ainda sem mover.
4. Executor, histórico e desfazer.
5. Ação Rápida, app, instalador.
6. Cask, README e página.
