import { Component, inject, signal } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';

import { jwtDecode } from 'jwt-decode';

import { hashTextSha256 } from '../util/sha256';
import { DecodedJWT } from '../util/DecodedToken';

@Component({
  imports: [RouterLink, ReactiveFormsModule],
  selector: 'app-login-page',
  styleUrl: './login-page.css',
  templateUrl: './login-page.html',
})
export class LoginPage {

  private fb = inject(FormBuilder);
  private router = inject(Router);

  showFailedText = signal(false);
  
  loginForm = this.fb.group({
    loginemail: ['', [Validators.required, Validators.email]],
    loginpassword: ['', [Validators.required]]
  });

  redirectToRolePage(role :string) {
    this.router.navigate(['']);
    switch (role) {
      case 'CLIENT':
        this.router.navigate(['client']);
        break;

      case 'MANAGER':
        this.router.navigate(['manager']);
        break;

      case 'SERVICE_OWNER':
        this.router.navigate(['owner']);
        break;
    }
  }

  async onSubmit() {
    if (this.loginForm.invalid) {
      this.showFailedText.set(true);
      return;
    }
    
    const formData = this.loginForm.value;
    
    try {
      const passwordHash = await hashTextSha256(formData.loginpassword ?? "");

      const response = await fetch("api/users/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=UTF-8",
        },
        body: JSON.stringify({
          email: formData.loginemail,
          password: passwordHash,
        })
      });

      const data = await response.json();
      if (!response.ok) {
        this.showFailedText.set(true);
        return;
      }
        
      localStorage.setItem("auth_token", data.token);

      const decodedToken = jwtDecode<DecodedJWT>(localStorage["auth_token"]);
      this.redirectToRolePage(decodedToken.role);
      
    } catch(error) {
      this.showFailedText.set(true);
    }
  }
}
