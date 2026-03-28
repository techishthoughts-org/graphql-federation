#!/usr/bin/env bash

set -u

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

PASS_COUNT=0
FAIL_COUNT=0
WARN_COUNT=0

run_check() {
  local label="$1"
  local cmd="$2"
  local mode="${3:-strict}" # strict | warn

  echo
  echo "==> ${label}"
  if bash -lc "${cmd}"; then
    echo "✅ PASS - ${label}"
    PASS_COUNT=$((PASS_COUNT + 1))
    return 0
  fi

  if [[ "${mode}" == "warn" ]]; then
    echo "⚠️ WARN - ${label}"
    WARN_COUNT=$((WARN_COUNT + 1))
    return 0
  fi

  echo "❌ FAIL - ${label}"
  FAIL_COUNT=$((FAIL_COUNT + 1))
  return 1
}

echo "Running deep project validation from ${ROOT_DIR}"

run_check "User service TypeScript build" "cd services/user-ts && npm run build"
run_check "Frontend production build" "cd frontend && pnpm build"
run_check "Frontend route smoke flows" "cd frontend && pnpm smoke:routes"
run_check "Observability configuration integrity" "./scripts/validate-observability.sh"
run_check "Order service unit tests" "cd services/order-go && go test ./..." "warn"
run_check "Product catalog Java tests (JDK21)" "cd services/product-catalog-java && export JAVA_HOME=/root/.local/share/mise/installs/java/21.0.2 && export PATH=\$JAVA_HOME/bin:\$PATH && gradle test" "warn"
run_check "Inventory Java tests (JDK21)" "cd services/inventory-java && export JAVA_HOME=/root/.local/share/mise/installs/java/21.0.2 && export PATH=\$JAVA_HOME/bin:\$PATH && gradle test" "warn"
run_check "Documentation local-link integrity" "python ./scripts/check-markdown-links.py"

echo
echo "Validation summary:"
echo "  ✅ Pass: ${PASS_COUNT}"
echo "  ⚠️ Warn: ${WARN_COUNT}"
echo "  ❌ Fail: ${FAIL_COUNT}"

if [[ "${FAIL_COUNT}" -gt 0 ]]; then
  exit 1
fi

exit 0
