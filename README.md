# TODO App - Full Stack + Performance Testing

## Structure du projet

```
todos/
├── todos-back/          # API Spring Boot (Java 21, H2, Swagger, Prometheus)
├── todos-front/         # Frontend Angular 18
├── K6/
│   ├── JDD/             # Jeux de données (CSV 10 000 TODOs)
│   └── scripts/         # Scripts K6 (load, endurance, stress, CI)
├── observabilite/       # Docker Compose (Prometheus + Grafana + InfluxDB)
└── ci_cd/               # GitHub Actions workflow + guide
```

## Démarrage rapide

### 1. Backend
```bash
cd todos-back
mvn spring-boot:run
```
- API : http://localhost:8080/api/todos
- Swagger : http://localhost:8080/swagger-ui.html
- H2 Console : http://localhost:8080/h2-console
- Prometheus : http://localhost:8080/actuator/prometheus

### 2. Frontend
```bash
cd todos-front
npm start
```
- App : http://localhost:4200

### 3. Observabilité (local)
```bash
cd observabilite
docker-compose up -d
```
- Grafana : http://localhost:3000 (admin/admin)
- Prometheus : http://localhost:9090

### 4. Tests K6

#### Local → InfluxDB
```bash
cd K6/scripts
./run-local.sh load-test.js
./run-local.sh endurance-test.js
./run-local.sh stress-test.js
```

#### Grafana Cloud
```bash
export K6_PROMETHEUS_RW_SERVER_URL=https://prometheus-xxx.grafana.net/api/prom/push
export K6_PROMETHEUS_RW_USERNAME=<id>
export K6_PROMETHEUS_RW_PASSWORD=<api_key>

./run-cloud.sh load-test.js
```

## Scripts K6

| Script | VUs | Durée | Objectif |
|--------|-----|-------|----------|
| `load-test.js` | 500 | ~10 min | Créer/modifier 100K TODOs |
| `endurance-test.js` | 100 | ~44 min | Détecter fuites mémoire |
| `stress-test.js` | 1000 | ~17 min | Trouver le point de rupture |
| `ci-test.js` | 50 | ~3.5 min | CI/CD rapide |
