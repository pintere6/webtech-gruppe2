import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';

import { hashTextSha256 } from '../util/sha256';

@Component({
  imports: [RouterLink, ReactiveFormsModule],
  selector: 'app-login-page',
  styleUrl: './login-page.css',
  templateUrl: './login-page.html',
})
export class LoginPage {

  private fb = inject(FormBuilder);

  showFailedText = signal(false);
  
  loginForm = this.fb.group({
    loginemail: ['', [Validators.required, Validators.email]],
    loginpassword: ['', [Validators.required]]
  });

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
      console.log(localStorage["auth_token"])
      // alert(await hashTextSha256(formData.loginpassword ?? "")); please remove things for testing after finishing testing

    } catch(error) {
      this.showFailedText.set(true);
    }
  }
}
