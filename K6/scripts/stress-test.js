import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { SharedArray } from 'k6/data';
import { Counter, Rate, Trend } from 'k6/metrics';
import { randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.2.0/index.js';

// ============================================================
// TEST DE STRESS
// Pousser l'application au-delà de ses limites pour identifier
// le point de rupture et le comportement sous charge extrême
// ============================================================

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

const todosData = new SharedArray('todos', function () {
  const data = open('../JDD/todos.csv').split('\n').slice(1);
  return data.filter(line => line.trim() !== '').map(line => {
    const parts = line.split(',');
    return {
      title: parts[0],
      description: parts[1],
      completed: parts[2] === 'true'
    };
  });
});

const createTrend = new Trend('stress_create_duration');
const updateTrend = new Trend('stress_update_duration');
const stressErrors = new Counter('stress_errors');
const successRate = new Rate('stress_success_rate');

export const options = {
  scenarios: {
    stress_create: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '1m', target: 100 },     // palier 1
        { duration: '2m', target: 100 },
        { duration: '1m', target: 250 },     // palier 2
        { duration: '2m', target: 250 },
        { duration: '1m', target: 500 },     // palier 3
        { duration: '2m', target: 500 },
        { duration: '1m', target: 750 },     // palier 4 - au-delà
        { duration: '2m', target: 750 },
        { duration: '1m', target: 1000 },    // palier 5 - stress max
        { duration: '2m', target: 1000 },
        { duration: '2m', target: 0 },       // ramp-down
      ],
      exec: 'stressCreate',
      tags: { scenario: 'stress_create' },
    },
    stress_update: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '3m', target: 0 },       // attendre des données
        { duration: '1m', target: 100 },
        { duration: '2m', target: 100 },
        { duration: '1m', target: 250 },
        { duration: '2m', target: 250 },
        { duration: '1m', target: 500 },
        { duration: '2m', target: 500 },
        { duration: '1m', target: 750 },
        { duration: '2m', target: 750 },
        { duration: '2m', target: 0 },
      ],
      exec: 'stressUpdate',
      tags: { scenario: 'stress_update' },
    },
  },
  thresholds: {
    'stress_create_duration': ['p(95)<5000'],  // seuils plus permissifs pour stress
    'stress_update_duration': ['p(95)<5000'],
    'http_req_failed': ['rate<0.20'],          // on tolère plus d'erreurs en stress
  },
};

const headers = { 'Content-Type': 'application/json' };

export function stressCreate() {
  group('Stress - Create', function () {
    const idx = randomIntBetween(0, todosData.length - 1);
    const todo = todosData[idx];

    const payload = JSON.stringify({
      title: `STRESS-${todo.title}-${Date.now()}-${__VU}`,
      description: todo.description,
      completed: false,
    });

    const res = http.post(`${BASE_URL}/api/todos`, payload, { headers });
    const ok = check(res, {
      'stress create 201': (r) => r.status === 201,
    });

    createTrend.add(res.timings.duration);
    successRate.add(ok);
    if (!ok) stressErrors.add(1);
  });

  sleep(randomIntBetween(1, 2) / 10); // sleep très court pour maximiser la charge
}

export function stressUpdate() {
  group('Stress - Update', function () {
    // Récupérer un TODO aléatoire via pagination
    const page = randomIntBetween(0, 5);
    const listRes = http.get(`${BASE_URL}/api/todos?page=${page}&size=1`);

    if (listRes.status !== 200 || !listRes.json('content') || listRes.json('content').length === 0) {
      sleep(0.5);
      return;
    }

    const todoId = listRes.json('content')[0].id;
    const idx = randomIntBetween(0, todosData.length - 1);
    const todo = todosData[idx];

    const payload = JSON.stringify({
      title: `STRESS-UPD-${todo.title}-${Date.now()}`,
      description: `Stress updated: ${todo.description}`,
      completed: !todo.completed,
    });

    const res = http.put(`${BASE_URL}/api/todos/${todoId}`, payload, { headers });
    const ok = check(res, {
      'stress update 200': (r) => r.status === 200,
    });

    updateTrend.add(res.timings.duration);
    successRate.add(ok);
    if (!ok) stressErrors.add(1);
  });

  sleep(randomIntBetween(1, 2) / 10);
}
