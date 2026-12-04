#!/usr/bin/env bash
# Launcher offline 100% independente para Linux (sem npm, sem node_modules, sem internet)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Detecta se está dentro de dist/, na raiz do projeto, ou em scripts/linux-offline/
PROJECT_ROOT="$SCRIPT_DIR"
if [ ! -f "$PROJECT_ROOT/package.json" ] && [ -f "$SCRIPT_DIR/../../package.json" ]; then
  PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
fi

if [ -f "$SCRIPT_DIR/index.html" ] && [ -d "$SCRIPT_DIR/assets" ]; then
  SITE_DIR="$SCRIPT_DIR"
elif [ -f "$PROJECT_ROOT/dist/index.html" ]; then
  SITE_DIR="$PROJECT_ROOT/dist"
elif [ -f "$PROJECT_ROOT/package.json" ] && command -v npm >/dev/null 2>&1; then
  echo "Pasta dist/ ainda não foi compilada neste pacote."
  if [ ! -d "$PROJECT_ROOT/node_modules" ]; then
    echo "Instalando dependências de build (sem usar sudo)..."
    (cd "$PROJECT_ROOT" && npm install --no-audit --no-fund)
  fi
  echo "Gerando versão offline em dist/..."
  (cd "$PROJECT_ROOT" && npm run build)
  SITE_DIR="$PROJECT_ROOT/dist"
else
  echo "Erro: pasta build (dist/index.html) não encontrada e 'npm' não está disponível no PATH."
  echo "Opções:"
  echo "  1) Se já tem Node.js/nvm, rode sem sudo: npm install && npm run build"
  echo "  2) Ou copie a pasta dist/ já compilada."
  read -r -p "Pressione Enter para sair..." || true
  exit 1
fi

PORT="${1:-4173}"
while command -v ss >/dev/null 2>&1 && ss -tuln | grep -q ":${PORT} "; do
  PORT=$((PORT + 1))
done

URL="http://127.0.0.1:${PORT}/"
SERVER_PID=""

cleanup() {
  if [ -n "$SERVER_PID" ] && kill -0 "$SERVER_PID" 2>/dev/null; then
    kill "$SERVER_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

echo "=================================================="
echo "  THE ARENA — O BAIRRO 3D (Modo Offline Linux)"
echo "=================================================="
echo "Pasta do jogo: $SITE_DIR"
echo "Endereço local: $URL"
echo ""

if command -v python3 >/dev/null 2>&1; then
  python3 -m http.server "$PORT" --bind 127.0.0.1 --directory "$SITE_DIR" >/dev/null 2>&1 &
  SERVER_PID=$!
elif command -v python >/dev/null 2>&1; then
  (cd "$SITE_DIR" && python -m SimpleHTTPServer "$PORT") >/dev/null 2>&1 &
  SERVER_PID=$!
elif command -v php >/dev/null 2>&1; then
  php -S "127.0.0.1:${PORT}" -t "$SITE_DIR" >/dev/null 2>&1 &
  SERVER_PID=$!
elif command -v busybox >/dev/null 2>&1; then
  busybox httpd -f -p "127.0.0.1:${PORT}" -h "$SITE_DIR" >/dev/null 2>&1 &
  SERVER_PID=$!
elif command -v node >/dev/null 2>&1; then
  node -e '
    const http = require("http"), fs = require("fs"), path = require("path");
    const root = process.argv[1], port = Number(process.argv[2]);
    const mime = {".html":"text/html",".js":"application/javascript",".css":"text/css",".json":"application/json",".webmanifest":"application/manifest+json",".svg":"image/svg+xml",".png":"image/png",".glb":"model/gltf-binary",".gltf":"model/gltf+json",".bin":"application/octet-stream",".wasm":"application/wasm"};
    http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url || "/").split("?")[0]);
      const safe = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, "");
      let file = path.join(root, safe === "/" ? "index.html" : safe);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, "index.html");
      const ext = path.extname(file);
      res.writeHead(200, {"Content-Type": mime[ext] || "application/octet-stream"});
      fs.createReadStream(file).pipe(res);
    }).listen(port, "127.0.0.1");
  ' "$SITE_DIR" "$PORT" >/dev/null 2>&1 &
  SERVER_PID=$!
else
  echo "Erro: nenhum servidor local encontrado (python3, php, busybox ou node)."
  echo "Instale python3 (padrão na maioria das distros Linux) e tente novamente."
  read -r -p "Pressione Enter para sair..." || true
  exit 1
fi

sleep 0.6
if ! kill -0 "$SERVER_PID" 2>/dev/null; then
  echo "Erro ao iniciar servidor local na porta ${PORT}."
  exit 1
fi

echo "Jogo pronto! Abrindo navegador em $URL"
echo "Dica: no Chromium/Chrome/Edge você pode clicar em 'Instalar App (Offline)'"
echo "      para criar um ícone nativo na área de trabalho do Linux."
echo ""
echo "Mantenha esta janela aberta enquanto joga. Pressione Ctrl+C para encerrar."

if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$URL" >/dev/null 2>&1 &
elif command -v sensible-browser >/dev/null 2>&1; then
  sensible-browser "$URL" >/dev/null 2>&1 &
fi

wait "$SERVER_PID"
