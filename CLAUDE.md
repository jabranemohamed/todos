# CLAUDE.md - Instructions pour Claude Code

## Projet
Application TODO fullstack avec tests de performance K6 et observabilité.

## Structure du projet
```
todos/
├── todos-back/          # Spring Boot 3.2 + Java 21 + H2 + Swagger + Prometheus
├── todos-front/         # Angular 18 (standalone components)
├── K6/
│   ├── JDD/             # Jeux de données CSV (10 000 TODOs)
│   └── scripts/         # Scripts K6 (load, endurance, stress, ci)
├── observabilite/       # Docker Compose (Prometheus + Grafana + InfluxDB)
└── ci_cd/               # GitHub Actions + guide de déploiement
```

## Stack technique
- **Backend** : Spring Boot 3.2.5, Java 21, H2 (in-memory), SpringDoc OpenAPI 2.5, Micrometer/Prometheus, Lombok
- **Frontend** : Angular 18, SCSS, standalone components, HttpClient
- **Tests perf** : K6 avec CSV SharedArray, métriques custom (Trend, Counter, Rate)
- **Observabilité** : Prometheus (scrape actuator), Grafana (dashboards K6 + Spring Boot), InfluxDB 1.8 (stockage K6 local)
- **CI/CD** : GitHub Actions, Render.com (déploiement gratuit), Grafana Cloud (Prometheus Remote Write)

## Commandes de développement
```bash
# Backend
cd todos-back && mvn spring-boot:run          # Port 8080
cd todos-back && mvn clean package -DskipTests # Build JAR

# Frontend
cd todos-front && npm start                    # Port 4200
cd todos-front && npx ng build                 # Build prod

# Observabilité
cd observabilite && docker-compose up -d       # Grafana :3000, Prometheus :9090, InfluxDB :8086

# K6 tests
cd K6/scripts && ./run-local.sh load-test.js       # → InfluxDB local
cd K6/scripts && ./run-cloud.sh stress-test.js     # → Grafana Cloud
```

## URLs principales (local)
- API : http://localhost:8080/api/todos
- Swagger : http://localhost:8080/swagger-ui.html
- H2 Console : http://localhost:8080/h2-console (jdbc:h2:mem:todosdb, user: sa, pas de mdp)
- Prometheus metrics : http://localhost:8080/actuator/prometheus
- Grafana : http://localhost:3000 (admin/admin)
- Frontend : http://localhost:4200

## API Endpoints
| Méthode | URL | Description |
|---------|-----|-------------|
| GET | /api/todos?page=0&size=20&sort=createdAt,desc | Liste paginée (20/page par défaut) |
| GET | /api/todos/{id} | Détail d'un TODO |
| POST | /api/todos | Créer un TODO |
| PUT | /api/todos/{id} | Modifier un TODO |
| DELETE | /api/todos/{id} | Supprimer un TODO |

## Scripts K6
| Script | VUs | Durée | Usage |
|--------|-----|-------|-------|
| load-test.js | 500 | ~10 min | Création + modification 100K TODOs |
| endurance-test.js | 100 | ~44 min | Soak test, détection fuites mémoire |
| stress-test.js | 1000 | ~17 min | Trouver le point de rupture |
| ci-test.js | 50 | ~3.5 min | CI/CD pipeline |

## Conventions
- Backend : architecture en couches (entity → repository → service → controller), DTOs séparés (Request/Response)
- Frontend : standalone components Angular, pas de NgModules
- K6 : CSV via SharedArray, métriques custom par script, thresholds adaptés par type de test
- Docker : host.docker.internal pour accéder au backend depuis les containers

## Fichiers de config importants
- `todos-back/src/main/resources/application.yml` : config Spring Boot, H2, Swagger, Actuator
- `observabilite/prometheus/prometheus.yml` : targets Prometheus
- `observabilite/grafana/provisioning/datasources/datasources.yml` : sources Grafana auto-provisionnées
- `ci_cd/.github/workflows/deploy-and-test.yml` : pipeline CI/CD
- `todos-back/render.yaml` : config déploiement Render.com

## Déploiement
- **Render.com** (gratuit) : Web Service Docker, plan free, voir `ci_cd/SETUP-GUIDE.md`
- **Grafana Cloud** (gratuit) : Prometheus Remote Write, voir variables K6_PROMETHEUS_RW_*

## Notes
- La base H2 est in-memory (create-drop) : les données sont perdues au redémarrage
- Le CORS est ouvert (origins = *) car pas de sécurité requise
- Les batch inserts sont optimisés (batch_size=50, order_inserts/updates=true)
- Le frontend utilise la nouvelle syntaxe Angular @if/@for (control flow)
