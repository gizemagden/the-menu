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
  http.post('/api/v1/users/login', () =>
    HttpResponse.json({
      message: 'ok',
      user: { id: 'u1', email: 'chef@example.com', username: 'chef' },
    }),
  ),
  http.post('/api/v1/users/create', () =>
    HttpResponse.json({ message: 'created' }, { status: 201 }),
  ),
  http.post('/api/v1/users/logout', () => HttpResponse.json({ message: 'ok' })),
];
