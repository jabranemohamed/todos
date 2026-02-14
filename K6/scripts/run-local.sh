#!/bin/bash
# ============================================================
# Lancer les tests K6 avec sortie vers InfluxDB local
# Prérequis: docker-compose up dans observabilite/
# ============================================================

SCRIPT=${1:-load-test.js}
BASE_URL=${2:-http://localhost:8080}

echo "====================================="
echo "  K6 Test Runner - InfluxDB Local"
echo "====================================="
echo "Script: $SCRIPT"
echo "Target: $BASE_URL"
echo ""

k6 run \
  --out influxdb=http://localhost:8086/k6 \
  -e BASE_URL=$BASE_URL \
  "$(dirname "$0")/$SCRIPT"
