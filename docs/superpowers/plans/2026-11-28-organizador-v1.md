# Organizador v1: plano de construção

> **Para quem executa:** seguir tarefa por tarefa (superpowers:executing-plans). Os passos usam caixas `- [ ]`.

**Objetivo:** botão direito no Finder → Organizar… → proposta de pastas por assunto com motivo, confirmar, desfazer.

**Arquitetura:** JavaScript do sistema (JXA) rodado por `osascript`. Um motor puro (fatos + regras → proposta), um analisador que lê os sinais dos arquivos, um executor que move e desfaz, e uma janela em HTML dentro de um `WKWebView`. O app é montado na máquina com `osacompile`.

**Tecnologias:** JXA, Cocoa, WebKit, PDFKit, zsh, Homebrew cask. Sem dependências externas.

**Desenho:** `docs/superpowers/specs/2026-11-28-organizador-design.md`

## Restrições globais

- macOS 13 ou mais novo; nada compilado; nenhuma dependência.
- Nenhum acesso à rede.
- Nunca sobrescrever; descartes só pela lixeira; nada é movido sem confirmação.
- Interface e mensagens em português do Brasil.
- Nenhum documento real no repositório.
- Mudança em relação ao desenho: uma segunda chamada com uma proposta aberta **soma** os arquivos à proposta atual em vez de abrir outra janela.

## Foco de revisão

1. Nome com aspas, emoji, acento decomposto (NFD) ou barra: mover e desfazer continuam certos (teste na Tarefa 4).
2. Dois arquivos de pastas diferentes com o mesmo nome indo para o mesmo destino: nenhum some (Tarefa 4).
3. PDF protegido por senha ou corrompido: cai na regra de tipo, sem travar (Tarefa 2).
4. Número longo que não é boleto (CNPJ + telefone colados): não vira boleto (Tarefa 1).
5. Desfazer quando o lugar original já foi ocupado por outro arquivo: volta como "nome 2" (Tarefa 4).

---

### Tarefa 1: motor e regras

**Arquivos:** `src/motor.js`, `src/regras.json`, `tests/motor.test.js`, `tests/rodar.sh`

**Produz:**
- `linhaDigitavel(texto) → bool`, `chaveNFe(texto) → bool`
- `semAcento(s) → string` (minúsculas, sem acento, NFC)
- `casa(cond, fato) → bool`
- `propor(fatos, regras) → { grupos: [{id, nome, destino, icone, motivo, itens: [i]}], atencao: [{i, motivo, grupo}], ignorados: [{i, porque}] }`
- Fato: `{ caminho, nome, ext, tamanho, criado, uti: [..], origem: [dominios], capturaDeTela, padroes: {linha_digitavel, chave_nfe}, duplicado, instaladorUsado: nomeDoApp|null, pasta, baixando }`

- [ ] Testes: linha de 47 com DVs certos casa, com um DV trocado não casa, 48 de arrecadação (mod 10 e mod 11) casa, "CNPJ + telefone" não casa; chave de NF-e válida casa, UF 99 não casa, mês 13 não casa; ordem das 9 regras; duplicado e instalador vão para `atencao` com o grupo alternativo; pasta e arquivo baixando vão para `ignorados`; `nome` ignora acento e caixa; `origem` casa subdomínio.
- [ ] Rodar `zsh tests/rodar.sh` e ver falhar.
- [ ] Implementar; rodar e ver passar; commit.

### Tarefa 2: analisador e modo sem janela

**Arquivos:** `src/analisador.js`, `src/organizar.js` (só o modo texto), `bin/organizador`, `tests/analisador.test.js`

**Produz:** `analisar(caminhos, aoProgredir) → fatos[]`; `fatoDe(caminho) → fato` (sem duplicado); `marcarDuplicados(fatos)`; `marcarInstaladores(fatos, apps)`; `listarPasta(dir) → caminhos` (primeiro nível, sem ocultos).

- [ ] Testes numa pasta temporária: extensão e tamanho; atributo de origem gravado com `xattr` vira domínio; dois arquivos iguais e um diferente de mesmo tamanho; PDF de texto gerado no teste com linha digitável; arquivo `.pdf` com lixo dentro não trava; `.crdownload` marcado como baixando; pasta marcada como pasta.
- [ ] `SEM_JANELA=1 bin/organizador ~/Downloads/*` imprime a proposta e não move nada; conferir contra a Downloads real.
- [ ] Commit.

### Tarefa 3: executor, histórico e desfazer

**Arquivos:** `src/executor.js`, `tests/executor.test.js`

**Produz:** `nomeLivre(dir, nome, ocupados) → nome`; `executar(plano) → registro` com `plano = { grupos: [{destino, caminhos}], lixeira: [caminhos], base: dir|null }` e `registro = { id, data, movimentos: [{de, para, lixeira}], pastasCriadas, falhas }`; `desfazer(registro) → { voltaram, naoEncontrados }`; `lerHistorico()`, `gravarHistorico(registro)`; `jaNoLugar(caminho, destino) → bool`.

- [ ] Testes em pasta temporária: move e cria pastas; colisão vira "nome 2.ext"; dois arquivos de mesmo nome no mesmo lote; nome com aspas, emoji e acento NFD; lixeira e volta da lixeira; desfazer remove pastas vazias; lugar original ocupado volta como "nome 2"; arquivo sumido entra em `naoEncontrados`; arquivo já dentro de pasta com o nome do destino não é movido.
- [ ] Commit.

### Tarefa 4: janela

**Arquivos:** `src/janela.html`, `src/organizar.js` (janela, mensagens, lotes de análise)

Mensagens página → script: `pronto`, `escolher`, `downloads`, `escolherBase`, `organizar {plano}`, `desfazer {id}`, `mostrar {caminho}`, `fechar`. Script → página: `receber({t: 'vazio'|'analisando'|'proposta'|'movendo'|'resultado'|'desfeito'|'base'|'erro', ...})`.

- [ ] A página abre sozinha num navegador com dados de exemplo (sem `window.webkit`) para conferir o visual em claro e escuro.
- [ ] Estados: vazio, analisando, proposta (cartões, Atenção desmarcada, arrastar e menu "Mover para…", renomear pasta, desmarcar, uma cópia sempre fica), resultado com Desfazer e ⌘Z, organizações recentes.
- [ ] `ORG_AUTOTESTE=1` confirma sozinho numa pasta temporária e sai com o registro, para testar ponta a ponta sem clique.
- [ ] Commit.

### Tarefa 5: app, Ação Rápida e instalador

**Arquivos:** `app/montar.sh`, `app/icone.svg`, `app/Organizador.icns`, `workflow/Organizar.workflow`, `install.sh`, `uninstall.sh`, `VERSION`, `LICENSE`

- [ ] `montar.sh` junta os `.js`, monta com `osacompile -s`, copia `janela.html` e `regras.json`, ajusta o Info.plist (id `io.github.luiz-claudio-rj.organizador`, textos de permissão, `public.item` em "Abrir com").
- [ ] A Ação Rápida aceita `public.item` e roda `open -a Organizador "$@"`.
- [ ] Instalar localmente e conferir que o app abre e recebe arquivos por `open -a`.
- [ ] Commit.

### Tarefa 6: cask, README e página

**Arquivos:** `packaging/homebrew-cask/finder-organizer.rb`, `README.md`, `docs/index.html`

- [ ] Cask no molde do Converter, sem `depends_on` de fórmula. README com o que faz, instalar, desinstalar, privacidade e como testar.
- [ ] Commit. Publicar (repositório no GitHub, tap) só com o sim do dono.
