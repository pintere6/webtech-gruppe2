import { Component, signal, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { jwtDecode } from 'jwt-decode';

import { DecodedJWT } from '../util/DecodedToken';

import { ClientPage } from '../client-page/client-page';
import { ManagerPage } from '../manager-page/manager-page';
import { OwnerPage } from '../owner-page/owner-page';

@Component({
  imports: [ClientPage, ManagerPage, OwnerPage, RouterLink],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  role = signal("");
  private router = inject(Router);

  ngOnInit(): void {
    this.role.set(jwtDecode<DecodedJWT>(localStorage["auth_token"]).role);
  }

  logout() {
    delete localStorage["auth_token"];
    this.router.navigate(['']);
  }
}
