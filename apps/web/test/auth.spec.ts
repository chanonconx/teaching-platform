import { describe, it, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useAuthStore } from '../src/stores/auth';

describe('auth store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('initializes with logged-out state', () => {
    const auth = useAuthStore();
    expect(auth.isLoggedIn).toBe(false);
    expect(auth.user).toBeNull();
  });

  it('determines teacher role and routes correctly', () => {
    const auth = useAuthStore();
    auth.user = { id: '1', email: 't@test.com', firstName: 'T', lastName: 'L', role: 'TEACHER' };
    auth.accessToken = 'token';
    expect(auth.isLoggedIn).toBe(true);
    expect(auth.isTeacher).toBe(true);
    expect(auth.isStudent).toBe(false);
    expect(auth.homeRoute).toBe('/t/classes');
  });

  it('determines student role and routes correctly', () => {
    const auth = useAuthStore();
    auth.user = { id: '2', email: 's@test.com', firstName: 'S', lastName: 'L', role: 'STUDENT', studentId: '65000001' };
    auth.accessToken = 'token';
    expect(auth.isLoggedIn).toBe(true);
    expect(auth.isAdmin).toBe(false);
    expect(auth.isTeacher).toBe(false);
    expect(auth.isStudent).toBe(true);
    expect(auth.homeRoute).toBe('/s/classes');
  });

  it('determines admin role and routes correctly', () => {
    const auth = useAuthStore();
    auth.user = { id: '3', email: 'a@test.com', firstName: 'A', lastName: 'L', role: 'ADMIN' };
    auth.accessToken = 'token';
    expect(auth.isLoggedIn).toBe(true);
    expect(auth.isAdmin).toBe(true);
    expect(auth.isTeacher).toBe(false);
    expect(auth.isStudent).toBe(false);
    expect(auth.homeRoute).toBe('/admin/teachers');
  });
});

