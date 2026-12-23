import { Component, inject, signal } from "@angular/core";
import { RouterLink, Router } from "@angular/router";
import { ReactiveFormsModule, FormBuilder, Validators } from "@angular/forms";

import { hashTextSha256 } from "../util/sha256";

@Component({
  imports: [RouterLink, ReactiveFormsModule],
  selector: "app-login-page",
  styleUrl: "./login-page.css",
  templateUrl: "./login-page.html",
})
export class LoginPage {

  private fb = inject(FormBuilder);
  private router = inject(Router);

  showFailedText = signal(false);
  isLoading = signal(false);

  loginForm = this.fb.group({
    loginemail: ["", [Validators.required, Validators.email]],
    loginpassword: ["", [Validators.required]]
  });

  async onSubmit() {
    this.isLoading = signal(true);

    if (this.loginForm.invalid) {
      this.showFailedText.set(true);
      this.isLoading.set(false);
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

      this.router.navigate(["dashboard"]);
      
    } catch(error) {
      this.showFailedText.set(true);
    } finally {
      this.isLoading.set(false); 
    }
  }
}
