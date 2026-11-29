# Organizador para Mac

Organize arquivos em pastas por assunto com o botão direito no Finder: **Ações Rápidas → Organizar…**
Você vê a proposta antes de qualquer arquivo sair do lugar, e pode desfazer depois.
Grátis, de código aberto e sem enviar nada para a internet.

**Página do projeto, com demonstração:** https://organizador.oluiz.dev/

Da mesma família do [Converter para Mac](https://github.com/luiz-claudio-rj/finder-converter).

## O que ele faz

Você seleciona os arquivos (ou manda organizar a pasta Downloads) e o Organizador propõe os grupos, dizendo o motivo de cada um:

| Grupo | Como reconhece |
|---|---|
| Financeiro/Boletos | PDF com linha digitável de boleto ou de conta de consumo, com os dígitos verificadores conferidos. Uma subpasta por mês de vencimento (`2026-11`) |
| Financeiro/Faturas | "Fatura" no nome, ou PDF de fatura de cartão reconhecido pelo texto |
| Financeiro/Extratos | "Extrato" no nome, ou PDF de extrato bancário reconhecido pelo texto |
| Financeiro/Comprovantes | Nome com "comprovante", ou PDF e imagem baixados do site de um banco |
| Notas fiscais | PDF ou XML com chave de acesso de NF-e válida, ou NFS-e e DANFE pelo nome ou pelo texto |
| Contratos e Currículos | Pelo nome do arquivo; contratos também pelo texto ("contratante" e "contratada") |
| WhatsApp | Recebido pelo app do WhatsApp, baixado do WhatsApp Web ou com o nome "WhatsApp Image…" |
| Prints | Capturas de tela do macOS e de apps como o Shottr, e gravações de tela |
| Imagens, Vídeos, Áudios, Planilhas, Documentos, Compactados, Instaladores | Tipo de arquivo |
| Código e dados | SQL, JSON, scripts, HTML e outros arquivos de programação |
| Outros | O que não se encaixou em nada |

Além disso, numa área separada e **desmarcada**, ele sugere para a Lixeira:

- **duplicados**: arquivos de conteúdo idêntico dentro da seleção (uma cópia sempre fica);
- **instaladores já usados**: `.dmg` e `.pkg` de apps que já estão em Aplicativos.

Na proposta você pode trocar um arquivo de grupo (arrastando ou pelo menu), renomear a pasta de um grupo, desmarcar arquivos, ignorar um grupo inteiro e escolher onde as pastas são criadas. O padrão é criar dentro da pasta onde os arquivos já estão.

## Nomes mais claros

Arquivo com nome que não diz nada ganha um nome que diz. A proposta mostra o nome novo com o de antes embaixo; dá para editar, manter o antigo em um arquivo ou desligar tudo de uma vez.

| Antes | Depois |
|---|---|
| `Fatura (1).pdf` | `Fatura Luz - Ampla Energia - venc. 2026-09-10.pdf` |
| `relatorio.pdf` | `Boleto - Residencial Aurora - venc. 2026-07-20.pdf` |
| `Fatura_MP_20260810.pdf` | `Fatura Cartão - Mercado Pago - venc. 2026-08-10.pdf` |
| `NFSe_696420_15.pdf` | `Nota fiscal 15 - Acme - 2026-07-31.pdf` |
| `download (3).pdf` | `Manual da lavadora LG 11kg.pdf` (o título gravado no PDF) |
| `Captura de Tela 2026-11-28 às 14.32.10.png` | `Print 2026-11-28 14h32.png` |
| `WhatsApp Image 2026-11-20 at 10.15.22.jpeg` | `WhatsApp Foto 2026-11-20 10h15.jpeg` |

- Em faturas e boletos, o tipo de conta, a empresa e o vencimento saem do texto do PDF. Sem empresa nem vencimento legíveis, o nome fica como está.
- Em notas fiscais, o nome leva o número, a data e a empresa. Com várias notas do mesmo emitente na seleção (as que você emitiu), a empresa é o cliente.
- Outros PDFs de nome genérico usam o título gravado no próprio PDF, quando ele existe e diz alguma coisa.
- O lápis ao lado de qualquer arquivo deixa escrever um nome à mão.
- Só muda nome genérico (`Fatura`, `boleto_38291`, `download`, um código, o nome de quem paga). Nome que você mesmo escreveu, como `Contrato aluguel.pdf`, não é tocado.
- Quem já está na pasta certa e tem nome genérico só troca de nome, sem sair do lugar.
- O Desfazer devolve o nome antigo.

### PDF com senha

Muita fatura chega protegida, e sem a senha não dá para ler nada. A janela avisa quantos PDFs estão assim e tem um campo para a senha (costuma ser o começo do CPF). Ela é tentada em todos os protegidos, fica só na memória enquanto a janela está aberta e não é gravada em lugar nenhum.

Marcando **Salvar sem senha**, cada PDF aberto vira uma cópia sem proteção, com as mesmas páginas, e o original protegido vai para a Lixeira. O Desfazer traz o original de volta.

## O que ele não faz

- Não move nada sem você confirmar a proposta.
- Não sobrescreve: se já existe um arquivo com o mesmo nome no destino, o novo entra como "nome 2".
- Não apaga: o que você marcar para descartar vai para a Lixeira do Mac.
- Não move pastas nem apps selecionados, e não mexe no que está dentro deles. A exceção é selecionar **uma única pasta**: aí ele organiza os arquivos soltos de dentro dela (as subpastas ficam como estão).
- Não acessa a internet. A leitura dos PDFs acontece no seu Mac.
- Não lê PDF escaneado (sem texto); esses são agrupados pelo tipo e mantêm o nome.
- Não adivinha senha de PDF: sem a senha certa, o arquivo é só agrupado.

## Desfazer

Logo depois de organizar, o botão **Desfazer** (ou ⌘Z) devolve tudo. Mais tarde, abra o app Organizador: as últimas organizações ficam em **Organizações recentes**.

O desfazer devolve o que ainda está onde o Organizador deixou. Se o lugar original foi ocupado por outro arquivo, o arquivo volta como "nome 2". O que você moveu ou renomeou depois é listado como não encontrado.

## Instalar

Requisitos: macOS 13 ou mais novo. Não depende de nenhum outro programa.

### Pelo Homebrew (recomendado)

```bash
brew install luiz-claudio-rj/tap/finder-organizer
```

Um comando só: o Homebrew monta o app no seu Mac, põe em Aplicativos, instala a Ação Rápida e liga ela no Finder, que reinicia sozinho. Para atualizar, `brew upgrade`. Para remover, `brew uninstall finder-organizer`.

### Pelo código

```bash
git clone https://github.com/luiz-claudio-rj/finder-organizer.git
cd finder-organizer && zsh install.sh
```

O instalador monta o app no seu Mac (por isso ele abre sem o aviso de "app não verificado"), põe em Aplicativos, instala a Ação Rápida em `~/Library/Services/Organizar.workflow`, liga ela no menu do Finder e reinicia o Finder.

Se "Organizar…" não aparecer: botão direito em qualquer arquivo → Ações Rápidas → Personalizar… e ligue **Organizar…**.

Na primeira vez, o macOS pergunta se o Organizador pode acessar a pasta dos arquivos (Downloads, Documentos, Mesa).

## Desinstalar

Pelo Homebrew: `brew uninstall finder-organizer`. Pelo código:

```bash
zsh uninstall.sh
```

## Regras

As regras ficam em [`src/regras.json`](src/regras.json), avaliadas em ordem: a primeira que casar decide o grupo. Para usar as suas, copie o arquivo para `~/Library/Application Support/Organizador/regras.json` e edite.

Condições: `extensao`, `uttype`, `nome` (`contem`, `comeca_com`, `regex`), `origem` (domínio de onde o arquivo foi baixado), `recebido_por` (app que baixou ou recebeu o arquivo: `WhatsApp`, `AirDrop`, `MSTeams`, `Brave`…), `conteudo` (`padrao`: `linha_digitavel` ou `chave_nfe`; `contem`, `contem_todas`, `contem_alguma`: trechos do texto do PDF), `captura_de_tela`, `duplicado`, `instalador_usado`, `tamanho`, `data`, combinadas com `todas` e `qualquer`.

Uma regra com `"subpasta": "mes"` cria, dentro da pasta de destino, uma subpasta por mês: o do vencimento, para boleto, ou o da data do arquivo.

## Problemas

O que o Organizador fez fica registrado em `~/Library/Logs/Organizador.log` (quantidades e falhas).

Para ver a proposta sem abrir a janela e **sem mover nada**:

```bash
SEM_JANELA=1 bin/organizador ~/Downloads/*
```

## Testes

```bash
zsh tests/rodar.sh
```

Rodam com o `osascript` do macOS, sem instalar nada. Os exemplos de boleto e nota fiscal são gerados nos próprios testes: não há documento real no repositório.

## Como é feito

JavaScript do sistema (JXA), sem compilação: `src/motor.js` (regras), `src/analisador.js` (lê os sinais de cada arquivo), `src/executor.js` (move, lixeira, histórico, desfazer), `src/janela.html` (a janela) e `src/organizar.js` (liga tudo). O desenho está em [`docs/superpowers/specs`](docs/superpowers/specs). A página do projeto fica em `docs/` e é atualizada por `python3 tools/gerar-pagina.py`, que copia a janela do app para a demonstração.

Licença MIT.
