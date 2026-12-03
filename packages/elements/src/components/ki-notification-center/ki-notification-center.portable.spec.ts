import { expect, it } from 'vitest';
import {
  isNotificationUnread,
  reconcileNotificationReadState,
} from './ki-notification-center.read';

it('drops local read ids that disappeared or were acknowledged', () => {
  const readIds = new Set(['active', 'acknowledged', 'removed']);
  const items = [
    { id: 'active', read: false },
    { id: 'acknowledged', read: true },
    { id: 'other', read: false },
  ];
  const active = reconcileNotificationReadState(items, readIds);
  expect([...active]).toEqual(['active']);
  expect(items.filter((item) => isNotificationUnread(item, active))).toEqual([
    { id: 'other', read: false },
  ]);
  expect(reconcileNotificationReadState(items, active)).toBe(active);
});
