import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';

@Component({
  imports: [RouterLink, ReactiveFormsModule],
  selector: 'app-login-page',
  styleUrl: './login-page.css',
  templateUrl: './login-page.html',
})
export class LoginPage {

  private fb = inject(FormBuilder);

  showFailedText: boolean = false;
  
  loginForm = this.fb.group({
    loginemail: ['', [Validators.required, Validators.email]],
    loginpassword: ['', [Validators.required]]
  });

  async onSubmit() {
    if (this.loginForm.invalid) {
      this.showFailedText = true;
      return;
    }
    
    const formData = this.loginForm.value;
    
    try {
      const response = await fetch("api/users/login", {
            method: "POST",
  headers: {
    "Content-Type": "application/json; charset=UTF-8",
  },
 body: JSON.stringify({
        email: formData.loginemail,

        password: formData.loginpassword,
    
      }),})
         const data = await response.json();
      
      localStorage.setItem("auth_token", data.token);
      console.log(localStorage["auth_token"])
    }catch(error) {
      this.showFailedText = true;

  }
  }
}
