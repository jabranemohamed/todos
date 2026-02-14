#!/bin/bash
# ============================================================
# Lancer les tests K6 avec sortie vers Grafana Cloud
#
# Prérequis:
# 1. Créer un compte Grafana Cloud: https://grafana.com/products/cloud/
# 2. Récupérer les credentials dans:
#    Grafana Cloud > Prometheus > Remote Write
# 3. Configurer les variables d'environnement:
#    export K6_CLOUD_TOKEN=<votre_token>
#    OU utiliser Prometheus remote write:
#    export K6_PROMETHEUS_RW_SERVER_URL=<url>
#    export K6_PROMETHEUS_RW_USERNAME=<username>
#    export K6_PROMETHEUS_RW_PASSWORD=<api_key>
# ============================================================

SCRIPT=${1:-load-test.js}
BASE_URL=${2:-http://localhost:8080}

echo "====================================="
echo "  K6 Test Runner - Grafana Cloud"
echo "====================================="
echo "Script: $SCRIPT"
echo "Target: $BASE_URL"
echo ""

# Option 1: Grafana Cloud K6 (via k6 cloud)
if [ -n "$K6_CLOUD_TOKEN" ]; then
  echo "Mode: Grafana Cloud K6"
  k6 cloud \
    -e BASE_URL=$BASE_URL \
    "$(dirname "$0")/$SCRIPT"
  exit $?
fi

# Option 2: Prometheus Remote Write vers Grafana Cloud
if [ -n "$K6_PROMETHEUS_RW_SERVER_URL" ]; then
  echo "Mode: Prometheus Remote Write"
  k6 run \
    --out experimental-prometheus-rw \
    -e BASE_URL=$BASE_URL \
    "$(dirname "$0")/$SCRIPT"
  exit $?
fi

echo "ERREUR: Aucune configuration Grafana Cloud détectée."
echo ""
echo "Option 1 - Grafana Cloud K6:"
echo "  export K6_CLOUD_TOKEN=<votre_token>"
echo ""
echo "Option 2 - Prometheus Remote Write:"
echo "  export K6_PROMETHEUS_RW_SERVER_URL=https://prometheus-xxx.grafana.net/api/prom/push"
echo "  export K6_PROMETHEUS_RW_USERNAME=<votre_user_id>"
echo "  export K6_PROMETHEUS_RW_PASSWORD=<votre_api_key>"
exit 1
