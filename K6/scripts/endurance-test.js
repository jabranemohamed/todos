import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { SharedArray } from 'k6/data';
import { Counter, Rate, Trend } from 'k6/metrics';
import { randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.2.0/index.js';

// ============================================================
// TEST D'ENDURANCE (SOAK TEST)
// Charge modérée sur une longue durée pour détecter les fuites
// mémoire, dégradation progressive, etc.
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

const createTrend = new Trend('endurance_create_duration');
const updateTrend = new Trend('endurance_update_duration');
const readTrend = new Trend('endurance_read_duration');
const deleteTrend = new Trend('endurance_delete_duration');
const errors = new Counter('endurance_errors');
const successRate = new Rate('endurance_success_rate');

export const options = {
  scenarios: {
    endurance: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '2m', target: 50 },    // ramp-up lent
        { duration: '5m', target: 100 },   // montée progressive
        { duration: '30m', target: 100 },  // plateau long - endurance
        { duration: '5m', target: 50 },    // descente progressive
        { duration: '2m', target: 0 },     // ramp-down
      ],
    },
  },
  thresholds: {
    'endurance_create_duration': ['p(95)<3000', 'p(99)<5000'],
    'endurance_update_duration': ['p(95)<3000', 'p(99)<5000'],
    'endurance_read_duration': ['p(95)<2000'],
    'endurance_success_rate': ['rate>0.95'],
    'http_req_failed': ['rate<0.05'],
  },
};

const headers = { 'Content-Type': 'application/json' };

export default function () {
  const action = randomIntBetween(1, 100);

  if (action <= 40) {
    // 40% - Création
    createTodo();
  } else if (action <= 70) {
    // 30% - Lecture (pagination)
    readTodos();
  } else if (action <= 90) {
    // 20% - Modification
    updateTodo();
  } else {
    // 10% - Suppression
    deleteTodo();
  }

  sleep(randomIntBetween(5, 15) / 10);
}

function createTodo() {
  group('Endurance - Create', function () {
    const idx = randomIntBetween(0, todosData.length - 1);
    const todo = todosData[idx];

    const payload = JSON.stringify({
      title: `${todo.title} - E${Date.now()}-${__VU}`,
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
  group('Endurance - Read', function () {
    const page = randomIntBetween(0, 10);
    const res = http.get(`${BASE_URL}/api/todos?page=${page}&size=20`);
    const ok = check(res, { 'read 200': (r) => r.status === 200 });
    readTrend.add(res.timings.duration);
    successRate.add(ok);
    if (!ok) errors.add(1);
  });
}

function updateTodo() {
  group('Endurance - Update', function () {
    const listRes = http.get(`${BASE_URL}/api/todos?page=0&size=1`);
    if (listRes.status !== 200 || !listRes.json('content') || listRes.json('content').length === 0) {
      return;
    }

    const todoId = listRes.json('content')[0].id;
    const idx = randomIntBetween(0, todosData.length - 1);
    const todo = todosData[idx];

    const payload = JSON.stringify({
      title: `Endurance-UPD: ${todo.title}`,
      description: `${todo.description} - updated`,
      completed: !todo.completed,
    });

    const res = http.put(`${BASE_URL}/api/todos/${todoId}`, payload, { headers });
    const ok = check(res, { 'update 200': (r) => r.status === 200 });
    updateTrend.add(res.timings.duration);
    successRate.add(ok);
    if (!ok) errors.add(1);
  });
}

function deleteTodo() {
  group('Endurance - Delete', function () {
    const listRes = http.get(`${BASE_URL}/api/todos?page=0&size=1`);
    if (listRes.status !== 200 || !listRes.json('content') || listRes.json('content').length === 0) {
      return;
    }

    const todoId = listRes.json('content')[0].id;
    const res = http.del(`${BASE_URL}/api/todos/${todoId}`);
    const ok = check(res, {
      'delete success': (r) => r.status === 204 || r.status === 404,
    });
    deleteTrend.add(res.timings.duration);
    successRate.add(ok);
    if (!ok) errors.add(1);
  });
}
