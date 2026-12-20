import {Routes} from '@angular/router';
import { LoginPage } from './login-page/login-page';
import { RegisterPage } from './register-page/register-page';
import { ResetPasswordPage } from './reset-password-page/reset-password-page';
import { ClientPage } from './client-page/client-page';
import { OwnerPage } from './owner-page/owner-page';
import { ManagerPage } from './manager-page/manager-page';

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
    path: 'client',
    component: ClientPage,
    title: 'Client Dashboard',
  },
  {
    path: 'owner',
    component: OwnerPage,
    title: 'Service Owner Dashboard',
  },
  {
    path: 'manager',
    component: ManagerPage,
    title: 'Manager Dashboard',
  }
];

export default routeConfig;