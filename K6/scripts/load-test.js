import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { SharedArray } from 'k6/data';
import { Counter, Rate, Trend } from 'k6/metrics';
import { randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.2.0/index.js';

// ============================================================
// LOAD TEST - Création de 100 000 TODOs + Modification de 100 000
// 500 VUs, montée progressive
// ============================================================

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

// Charger le JDD CSV
const todosData = new SharedArray('todos', function () {
  const data = open('../JDD/todos.csv').split('\n').slice(1); // skip header
  return data.filter(line => line.trim() !== '').map(line => {
    const parts = line.split(',');
    return {
      title: parts[0],
      description: parts[1],
      completed: parts[2] === 'true'
    };
  });
});

// Métriques custom
const createTodoTrend = new Trend('todo_create_duration');
const updateTodoTrend = new Trend('todo_update_duration');
const createErrors = new Counter('todo_create_errors');
const updateErrors = new Counter('todo_update_errors');
const successRate = new Rate('success_rate');

export const options = {
  scenarios: {
    create_todos: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '1m', target: 100 },   // ramp-up
        { duration: '3m', target: 500 },   // montée vers 500 VUs
        { duration: '5m', target: 500 },   // plateau 500 VUs
        { duration: '1m', target: 0 },     // ramp-down
      ],
      exec: 'createTodos',
      tags: { scenario: 'create' },
    },
    update_todos: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '2m', target: 0 },     // attendre la création
        { duration: '1m', target: 100 },
        { duration: '3m', target: 500 },
        { duration: '5m', target: 500 },
        { duration: '1m', target: 0 },
      ],
      exec: 'updateTodos',
      tags: { scenario: 'update' },
    },
  },
  thresholds: {
    'todo_create_duration': ['p(95)<2000'],
    'todo_update_duration': ['p(95)<2000'],
    'success_rate': ['rate>0.95'],
    'http_req_failed': ['rate<0.05'],
  },
};

const headers = { 'Content-Type': 'application/json' };

export function createTodos() {
  group('Create TODO', function () {
    const idx = randomIntBetween(0, todosData.length - 1);
    const todo = todosData[idx];

    const payload = JSON.stringify({
      title: `${todo.title} - ${Date.now()}-${__VU}`,
      description: todo.description,
      completed: false,
    });

    const res = http.post(`${BASE_URL}/api/todos`, payload, { headers });
    const success = check(res, {
      'create status 201': (r) => r.status === 201,
      'create has id': (r) => r.json('id') !== undefined,
    });

    createTodoTrend.add(res.timings.duration);
    successRate.add(success);
    if (!success) createErrors.add(1);
  });

  sleep(randomIntBetween(1, 3) / 10);
}

export function updateTodos() {
  group('Update TODO', function () {
    // Récupérer un TODO existant
    const listRes = http.get(`${BASE_URL}/api/todos?page=0&size=1&sort=createdAt,desc`);
    if (listRes.status !== 200 || !listRes.json('content') || listRes.json('content').length === 0) {
      sleep(1);
      return;
    }

    const todoId = listRes.json('content')[0].id;
    const idx = randomIntBetween(0, todosData.length - 1);
    const todo = todosData[idx];

    const payload = JSON.stringify({
      title: `Updated: ${todo.title} - ${Date.now()}`,
      description: `Modified: ${todo.description}`,
      completed: !todo.completed,
    });

    const res = http.put(`${BASE_URL}/api/todos/${todoId}`, payload, { headers });
    const success = check(res, {
      'update status 200': (r) => r.status === 200,
      'update title changed': (r) => r.json('title').startsWith('Updated:'),
    });

    updateTodoTrend.add(res.timings.duration);
    successRate.add(success);
    if (!success) updateErrors.add(1);
  });

  sleep(randomIntBetween(1, 3) / 10);
}
