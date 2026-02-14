import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { SharedArray } from 'k6/data';
import { Counter, Rate, Trend } from 'k6/metrics';
import { randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.2.0/index.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.2/index.js';

// ============================================================
// CI/CD TEST - 50 VUs - Résultats vers Grafana Cloud
// Script léger pour pipeline CI/CD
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

const createTrend = new Trend('ci_create_duration');
const updateTrend = new Trend('ci_update_duration');
const readTrend = new Trend('ci_read_duration');
const errors = new Counter('ci_errors');
const successRate = new Rate('ci_success_rate');

export const options = {
  scenarios: {
    ci_test: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 10 },   // warm-up
        { duration: '30s', target: 50 },   // ramp-up to 50 VUs
        { duration: '2m', target: 50 },    // plateau
        { duration: '30s', target: 0 },    // ramp-down
      ],
    },
  },
  thresholds: {
    'ci_create_duration': ['p(95)<3000'],
    'ci_update_duration': ['p(95)<3000'],
    'ci_read_duration': ['p(95)<2000'],
    'ci_success_rate': ['rate>0.90'],
    'http_req_failed': ['rate<0.10'],
  },
};

const headers = { 'Content-Type': 'application/json' };

export default function () {
  const action = randomIntBetween(1, 100);

  if (action <= 40) {
    createTodo();
  } else if (action <= 70) {
    readTodos();
  } else {
    updateTodo();
  }

  sleep(randomIntBetween(3, 8) / 10);
}

function createTodo() {
  group('CI - Create', function () {
    const idx = randomIntBetween(0, todosData.length - 1);
    const todo = todosData[idx];

    const payload = JSON.stringify({
      title: `CI-${todo.title}-${Date.now()}`,
      description: todo.description,
      completed: false,
    });

    const res = http.post(`${BASE_URL}/api/todos`, payload, { headers });
    const ok = check(res, { 'create 201': (r) => r.status === 201 });
    createTrend.add(res.timings.duration);
    successRate.add(ok);
    if (!ok) errors.add(1);
  });
}

function readTodos() {
  group('CI - Read', function () {
    const page = randomIntBetween(0, 5);
    const res = http.get(`${BASE_URL}/api/todos?page=${page}&size=20`);
    const ok = check(res, { 'read 200': (r) => r.status === 200 });
    readTrend.add(res.timings.duration);
    successRate.add(ok);
    if (!ok) errors.add(1);
  });
}

function updateTodo() {
  group('CI - Update', function () {
    const listRes = http.get(`${BASE_URL}/api/todos?page=0&size=1`);
    if (listRes.status !== 200 || !listRes.json('content') || listRes.json('content').length === 0) {
      return;
    }

    const todoId = listRes.json('content')[0].id;
    const idx = randomIntBetween(0, todosData.length - 1);
    const todo = todosData[idx];

    const payload = JSON.stringify({
      title: `CI-UPD-${todo.title}`,
      description: `CI update: ${todo.description}`,
      completed: !todo.completed,
    });

    const res = http.put(`${BASE_URL}/api/todos/${todoId}`, payload, { headers });
    const ok = check(res, { 'update 200': (r) => r.status === 200 });
    updateTrend.add(res.timings.duration);
    successRate.add(ok);
    if (!ok) errors.add(1);
  });
}

export function handleSummary(data) {
  return {
    stdout: textSummary(data, { indent: '  ', enableColors: true }),
    'k6-results/summary.json': JSON.stringify(data, null, 2),
  };
}
