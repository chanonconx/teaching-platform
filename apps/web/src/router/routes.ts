import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('layouts/MainLayout.vue'),
    children: [
      { path: '', name: 'home', component: () => import('pages/HomeRedirect.vue') },
      { path: 'login', name: 'login', component: () => import('pages/auth/LoginPage.vue'), meta: { guestOnly: true } },
      { path: 'register', name: 'register', component: () => import('pages/auth/RegisterPage.vue'), meta: { guestOnly: true } },
      { path: 'join/:classId', name: 'join', component: () => import('pages/JoinClassPage.vue'), meta: { requiresAuth: true } },
    ],
  },
  {
    path: '/admin',
    component: () => import('layouts/MainLayout.vue'),
    meta: { requiresAuth: true, role: 'ADMIN' },
    children: [
      { path: '', redirect: '/admin/teachers' },
      { path: 'teachers', name: 'admin-teachers', component: () => import('pages/admin/TeachersPage.vue') },
    ],
  },
  {
    path: '/t',
    component: () => import('layouts/MainLayout.vue'),
    meta: { requiresAuth: true, role: 'TEACHER' },
    children: [
      { path: '', redirect: '/t/classes' },
      { path: 'classes', name: 't-classes', component: () => import('pages/teacher/ClassesPage.vue') },
      { path: 'classes/:id', name: 't-class', component: () => import('pages/teacher/ClassPage.vue'), props: true },
      { path: 'classes/:id/assignments/new', name: 't-assignment-new', component: () => import('pages/teacher/AssignmentFormPage.vue'), props: true },
      { path: 'assignments/:aid/edit', name: 't-assignment-edit', component: () => import('pages/teacher/AssignmentFormPage.vue'), props: true },
      { path: 'assignments/:aid/submissions', name: 't-submissions', component: () => import('pages/teacher/SubmissionsPage.vue'), props: true },
      { path: 'classes/:id/exams/new', name: 't-exam-new', component: () => import('pages/teacher/ExamFormPage.vue'), props: true },
      { path: 'exams/:eid/edit', name: 't-exam-edit', component: () => import('pages/teacher/ExamFormPage.vue'), props: true },
      { path: 'exams/:eid/monitor', name: 't-exam-monitor', component: () => import('pages/teacher/ExamMonitorPage.vue'), props: true },
      { path: 'exams/:eid/grade', name: 't-exam-grade', component: () => import('pages/teacher/ExamGradePage.vue'), props: true },
      { path: 'classes/:id/dashboard/:studentId', name: 't-student-dashboard', component: () => import('pages/teacher/StudentDashboardPage.vue'), props: true },
      { path: 'videos/:vid', name: 't-video', component: () => import('pages/student/VideoPage.vue'), props: true },
    ],
  },
  {
    path: '/s',
    component: () => import('layouts/MainLayout.vue'),
    meta: { requiresAuth: true, role: 'STUDENT' },
    children: [
      { path: '', redirect: '/s/classes' },
      { path: 'classes', name: 's-classes', component: () => import('pages/student/ClassesPage.vue') },
      { path: 'classes/:id', name: 's-class', component: () => import('pages/student/ClassPage.vue'), props: true },
      { path: 'assignments/:aid', name: 's-assignment', component: () => import('pages/student/AssignmentPage.vue'), props: true },
      { path: 'code-problems/:pid', name: 's-code', component: () => import('pages/student/CodeProblemPage.vue'), props: true },
      { path: 'exams/:eid', name: 's-exam', component: () => import('pages/student/ExamIntroPage.vue'), props: true },
      { path: 'attempts/:id/result', name: 's-attempt-result', component: () => import('pages/student/AttemptResultPage.vue'), props: true },
      { path: 'videos/:vid', name: 's-video', component: () => import('pages/student/VideoPage.vue'), props: true },
    ],
  },
  {
    // หน้าสอบใช้ layout เปล่า (ไม่มี drawer) เพื่อลดสิ่งรบกวน
    path: '/s/attempts/:id',
    name: 's-attempt',
    component: () => import('pages/student/ExamAttemptPage.vue'),
    props: true,
    meta: { requiresAuth: true, role: 'STUDENT' },
  },
  { path: '/:catchAll(.*)*', component: () => import('pages/ErrorNotFound.vue') },
];

export default routes;
