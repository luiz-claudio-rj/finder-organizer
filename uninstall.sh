#!/bin/zsh
# Remove o Organizador. Não mexe nos arquivos que você organizou.
# Uso:  ./uninstall.sh

CHAVE="(null) - Organizar… - runWorkflowAsService"

rm -rf "$HOME/Library/Services/Organizar.workflow"
for app in /Applications/Organizador.app "$HOME/Applications/Organizador.app"; do
  # só apaga se for mesmo o nosso app
  [[ $(defaults read "$app/Contents/Info" CFBundleIdentifier 2>/dev/null) == io.github.luiz-claudio-rj.organizador ]] || continue
  osascript -e 'tell application id "io.github.luiz-claudio-rj.organizador" to quit' >/dev/null 2>&1
  rm -rf "$app"
done
# tira o "ligado" da ação (passa pelo defaults para o macOS não sobrescrever a mudança)
TMP=$(mktemp -t organizador-pbs).plist
if defaults export pbs "$TMP" 2>/dev/null \
   && /usr/libexec/PlistBuddy -c "Delete :NSServicesStatus:'$CHAVE'" "$TMP" 2>/dev/null; then
  defaults import pbs "$TMP"
fi
rm -f "$TMP"
/System/Library/CoreServices/pbs -flush >/dev/null 2>&1
/System/Library/CoreServices/pbs -update >/dev/null 2>&1
killall Finder 2>/dev/null

echo "Organizador removido."
echo "O histórico (usado para desfazer) continua em ~/Library/Application Support/Organizador e o"
echo "registro em ~/Library/Logs/Organizador.log. Pode apagar os dois se não for mais desfazer nada."
