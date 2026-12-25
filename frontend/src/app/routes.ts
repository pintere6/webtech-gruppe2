import { Routes } from '@angular/router';
import { LoginPage } from './login-page/login-page';
import { RegisterPage } from './register-page/register-page';
import { ResetPasswordPage } from './reset-password-page/reset-password-page';
import { Dashboard } from './dashboard/dashboard';
import { WorklogPage } from './worklog-page/worklog-page';
import { History } from './history/history';

const routeConfig: Routes = [
  {
    path: '',
    component: LoginPage,
    title: 'Log In',
  },
  {
    path: 'register',
    component: RegisterPage,
    title: 'New User',
  },
  {
    path: 'resetpassword',
    component: ResetPasswordPage,
    title: 'Reset Password',
  },
  {
    path: 'worklog/:ticket',
    component: WorklogPage,
    title: 'Work log'
  },
  {
    path: 'dashboard',
    component: Dashboard,
    title: 'Dashboard',
  },
  {
    path: 'history',
    component: History,
    title: 'History',
  }
];

export default routeConfig;