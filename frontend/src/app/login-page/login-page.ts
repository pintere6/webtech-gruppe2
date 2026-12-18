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

  onSubmit() {
    if (this.loginForm.invalid) {
      this.showFailedText = true;
      return;
    }
    
    const formData = this.loginForm.value;
    
    // placeholder
    alert(`email: ${formData.loginemail}\npassword: ${formData.loginpassword}`);
  }
}
