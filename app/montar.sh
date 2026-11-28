#!/bin/zsh
# Monta o Organizador.app com o osacompile (já vem no macOS, não precisa do Xcode).
# Uso: zsh app/montar.sh <destino/Organizador.app>
# O app é montado no próprio Mac, por isso abre sem o aviso de "app não verificado".
set -e
APP="$1"; AQUI="${0:A:h}"; RAIZ="${AQUI:h}"
[[ $APP == *.app ]] || { echo "Uso: zsh app/montar.sh <destino/Organizador.app>" >&2; exit 1; }

rm -rf "$APP"
mkdir -p "${APP:h}"
JUNTO=$(mktemp -t organizador).js
cat "$RAIZ"/src/{motor,analisador,executor,organizar}.js > "$JUNTO"
osacompile -l JavaScript -s -o "$APP" "$JUNTO" 2>/dev/null
rm -f "$JUNTO"

REC="$APP/Contents/Resources"; PL="$APP/Contents/Info.plist"
# cat em vez de cp: não carrega a marca de quarentena do download para dentro do app
cat "$RAIZ/src/janela.html" > "$REC/janela.html"
cat "$RAIZ/src/regras.json" > "$REC/regras.json"
rm -f "$REC/Assets.car" "$REC"/*.icns
cat "$AQUI/Organizador.icns" > "$REC/Organizador.icns"

por() { plutil -replace "$@" "$PL"; }
plutil -remove CFBundleIconName "$PL" 2>/dev/null || true
for k in AppleEvents AppleMusic Calendars Camera Contacts HomeKit Microphone PhotoLibrary Reminders Siri SystemAdministration; do
  plutil -remove "NS${k}UsageDescription" "$PL" 2>/dev/null || true   # o applet padrão declara; o Organizador não usa
done
por CFBundleIdentifier -string io.github.luiz-claudio-rj.organizador
por CFBundleName -string Organizador
por CFBundleIconFile -string Organizador
por CFBundleDevelopmentRegion -string pt_BR
por CFBundleShortVersionString -string "$(<"$RAIZ/VERSION")"
por CFBundleVersion -string "$(<"$RAIZ/VERSION")"
por LSMinimumSystemVersion -string 13.0
por LSApplicationCategoryType -string public.app-category.utilities
por NSHumanReadableCopyright -string "Licença MIT"
for k in Desktop Documents Downloads; do
  por "NS${k}FolderUsageDescription" -string "Para ler os arquivos que você escolheu e movê-los para as pastas que você confirmar."
done
por NSRemovableVolumesUsageDescription -string "Para ler os arquivos que você escolheu e movê-los para as pastas que você confirmar."
por NSNetworkVolumesUsageDescription -string "Para ler os arquivos que você escolheu e movê-los para as pastas que você confirmar."
# Recebe qualquer arquivo pelo ícone do Dock e pelo "Abrir com". Alternate: nunca vira o programa padrão.
por CFBundleDocumentTypes -json '[
  {"CFBundleTypeName":"Arquivo para organizar","CFBundleTypeRole":"Viewer","LSHandlerRank":"Alternate",
   "LSItemContentTypes":["public.item"]}]'
codesign --force --sign - "$APP" 2>/dev/null
