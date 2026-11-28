#!/bin/zsh
# Instala o Organizador: botão direito no Finder → Ações Rápidas → Organizar…
# Uso:  ./install.sh
set -e
cd "${0:A:h}"

SERVICOS="$HOME/Library/Services"
CHAVE="(null) - Organizar… - runWorkflowAsService"   # nome que o macOS usa para ligar/desligar a ação

verde() { print -P "%F{green}✓%f $1"; }
erro()  { print -P "%F{red}✗%f $1"; }

[[ $(uname) == Darwin ]] || { erro "O Organizador só funciona no macOS."; exit 1; }

# 1. O app, em /Applications ou, sem permissão, em ~/Applications. Não depende de mais nada.
APPS=/Applications; [[ -w $APPS ]] || { APPS="$HOME/Applications"; mkdir -p "$APPS"; }
osascript -e 'tell application id "io.github.luiz-claudio-rj.organizador" to quit' >/dev/null 2>&1 || true
zsh app/montar.sh "$APPS/Organizador.app"
verde "App instalado em $APPS/Organizador.app"

# 2. Ação Rápida: só entrega os arquivos selecionados ao app
mkdir -p "$SERVICOS"
rm -rf "$SERVICOS/Organizar.workflow"
cp -R workflow/Organizar.workflow "$SERVICOS/"
verde "Ação Rápida instalada em ~/Library/Services/Organizar.workflow"

# 3. Liga a ação no menu de contexto e nas Ações Rápidas do Finder
defaults write pbs NSServicesStatus -dict-add "\"$CHAVE\"" \
  '<dict><key>presentation_modes</key><dict>
     <key>ContextMenu</key><true/><key>FinderPreview</key><true/>
     <key>ServicesMenu</key><true/><key>TouchBar</key><false/>
   </dict></dict>'
/System/Library/CoreServices/pbs -flush >/dev/null 2>&1 || true
/System/Library/CoreServices/pbs -update >/dev/null 2>&1 || true
verde "Ação ativada no Finder"

# 4. O Finder só lê a lista de ações ao abrir
killall Finder 2>/dev/null || true
verde "Finder reiniciado"

echo
print -P "%BPronto!%b Selecione arquivos no Finder, clique com o botão direito e escolha"
print -P "%BAções Rápidas → Organizar…%b, ou abra o app %BOrganizador%b."
echo
echo "Se não aparecer: botão direito → Ações Rápidas → Personalizar… e ligue \"Organizar…\"."
