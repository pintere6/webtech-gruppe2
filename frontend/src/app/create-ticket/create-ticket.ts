import { Component, inject, signal } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { jwtDecode } from 'jwt-decode';
import { kickOut } from '../util/kick';

import { DecodedJWT } from '../util/DecodedToken';
@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-create-ticket',
  styleUrl: './create-ticket.css',
  templateUrl: 'create-ticket.html',
})
export class CreateTicket {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  user = jwtDecode<DecodedJWT>(localStorage['auth_token']);

  showFailedText = signal(false);
  isLoading = signal(false);
  createTicketForm = this.fb.group({
    title: ['', [Validators.required]],
    desc: ['', [Validators.required]],
  });
  async onSubmit() {
    this.isLoading = signal(true);
    if (this.createTicketForm.invalid) {
      this.showFailedText.set(true);
      this.isLoading.set(false);
      return;
    }

    const formData = this.createTicketForm.value;

    // try {
    //   const response = await fetch('api/users/login', {
    //     method: 'POST',
    //     headers: {
    //       'Content-Type': 'application/json; charset=UTF-8',
    //     },
    //     body: JSON.stringify({
    //       email: formData.loginemail,
    //       password: passwordHash,
    //     }),
    //   });

    //   const data = await response.json();
    //   if (!response.ok) {
    //     this.showFailedText.set(true);
    //     return;
    //   }

    //   localStorage.setItem('auth_token', data.token);

    //   this.router.navigate(['dashboard']);
    // } catch (error) {
    //   this.showFailedText.set(true);
    // } finally {
    //   this.isLoading.set(false);
    // }
  }
}
