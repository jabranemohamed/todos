# Guide de configuration CI/CD

## 1. Déploiement gratuit sur Render.com

### Étapes :
1. Créer un compte sur [render.com](https://render.com)
2. Cliquer sur **New > Web Service**
3. Connecter votre repo GitHub
4. Configurer :
   - **Root Directory** : `todos-back`
   - **Runtime** : Docker
   - **Plan** : Free
5. Ajouter la variable d'environnement :
   - `JAVA_TOOL_OPTIONS` = `-Xmx256m`
6. Déployer

### URL de votre API :
```
https://<votre-service>.onrender.com/swagger-ui.html
```

## 2. Grafana Cloud (gratuit)

### Étapes :
1. Créer un compte sur [grafana.com/products/cloud](https://grafana.com/products/cloud/)
2. Aller dans **Connections > Add new connection > Prometheus**
3. Récupérer :
   - `Remote Write URL` (ex: `https://prometheus-xxx.grafana.net/api/prom/push`)
   - `Username` (ID numérique)
   - `API Key` (créer dans Security > API Keys)

## 3. GitHub Actions Secrets

Ajouter ces secrets dans votre repo GitHub :
```
RENDER_API_KEY         → API Key Render.com
RENDER_SERVICE_ID      → ID du service Render
RENDER_HOSTNAME        → <service>.onrender.com
RENDER_BASE_URL        → https://<service>.onrender.com

K6_PROMETHEUS_RW_SERVER_URL  → URL Prometheus Remote Write
K6_PROMETHEUS_RW_USERNAME    → Username Grafana Cloud
K6_PROMETHEUS_RW_PASSWORD    → API Key Grafana Cloud
```

## 4. Lancer le pipeline

Le pipeline se déclenche automatiquement sur push vers `main`, ou manuellement via **Actions > Run workflow**.
