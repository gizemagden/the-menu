import { http, HttpResponse } from 'msw';
import type { MenuItem } from '../src/types';

export const sampleItems: MenuItem[] = [
  {
    _id: 'm1',
    name: 'tomato soup',
    description: 'Roasted tomatoes with basil and cream.',
    type: 'starter',
    price: '6.50',
  },
  {
    _id: 'm2',
    name: 'grilled salmon',
    description: 'Served with lemon butter and seasonal greens.',
    type: 'main',
    price: '18.00',
  },
  {
    _id: 'm3',
    name: 'chocolate tart',
    description: 'Dark chocolate ganache on a buttery crust.',
    type: 'dessert',
    price: '7.25',
  },
];

export const sampleUser = { id: 'u1', email: 'chef@example.com', username: 'chef' };

/**
 * Stories render signed in because `POST /api/v1/auth/refresh` succeeds by default.
 * To render a story signed OUT, override it in the story:
 *   beforeEach({ msw }) { msw.use(signedOutRefreshHandler); }
 */
export const signedOutRefreshHandler = http.post('/api/v1/auth/refresh', () =>
  HttpResponse.json({ message: 'Invalid or expired session.' }, { status: 401 }),
);

export const mswHandlers = [
  http.get('/api/v1/menuItems/getMenuItems', () => HttpResponse.json(sampleItems)),
  http.post('/api/v1/menuItems/create', () =>
    HttpResponse.json({ message: 'created', menuItem: sampleItems[0] }, { status: 201 }),
  ),
  http.patch('/api/v1/menuItems/update/:id', () =>
    HttpResponse.json({ message: 'updated', menuItem: sampleItems[0] }),
  ),
  http.delete('/api/v1/menuItems/delete/:id', () =>
    HttpResponse.json({ message: 'deleted' }),
  ),
  http.post('/api/v1/auth/login', () =>
    HttpResponse.json({ message: 'ok', user: sampleUser, accessToken: 'story-token' }),
  ),
  http.post('/api/v1/auth/refresh', () =>
    HttpResponse.json({ accessToken: 'story-token', user: sampleUser }),
  ),
  http.post('/api/v1/auth/logout', () => HttpResponse.json({ message: 'ok' })),
  http.get('/api/v1/users/me', () => HttpResponse.json({ user: sampleUser })),
  http.post('/api/v1/users/create', () =>
    HttpResponse.json({ message: 'created' }, { status: 201 }),
  ),
];
