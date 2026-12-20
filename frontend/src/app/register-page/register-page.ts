import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators, AbstractControl, ValidationErrors } from '@angular/forms';

import { hashTextSha256 } from '../util/sha256';

function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get("registerpassword")?.value;
  const confirm = group.get("registerpasswordconfirm")?.value;

  if (!password || !confirm || password === confirm) {
    return null;
  }

  return { passwordMismatch: true };
}

@Component({
  imports: [RouterLink, ReactiveFormsModule],
  selector: 'app-register-page',
  styleUrl: '../login-page/login-page.css',
  templateUrl: './register-page.html',
})
export class RegisterPage implements OnInit {

  private fb = inject(FormBuilder);
    private router = inject(Router);
  
  questions_data: any[]= [];
  failureText = signal("");
  isLoading = signal(false)

  registerForm = this.fb.group({
    registeremail: ['', [Validators.required, Validators.email]],
    registerfirstname: ['', [Validators.required]], 
    registerlastname: ['', [Validators.required]],
    registerpassword: ['', [Validators.required, Validators.minLength(8)]],
    registerpasswordconfirm: ['', [Validators.required, Validators.minLength(8)]],
    registersecurityquestion: ['', [Validators.required]],
    registerquestionanswer: ['', [Validators.required]],
  

  }, {
    validators: passwordMatchValidator
  });


  ngOnInit() :void {

    this.getQuestions()
    .then(response => {
      this.questions_data = response;
    })
    .catch(err => {
      alert("error: " + err);
    })
  }

  async getQuestions() {
    const response = await fetch("api/security-questions");
    const data = await response.json();
  
    if (!response.ok) {
      this.failureText.set(response.status + " Failed to fetch security questions from backend.");
      return [];
    }
  
    return data;
  }

  async onSubmit() {
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.failureText.set("");
    if (this.registerForm.invalid) {
      // specific error messages
      if (this.registerForm.hasError('passwordMismatch')) {
        this.failureText.set("Passwords do not match");
      } else {
        this.failureText.set("Please enter valid values");
      }
      this.isLoading.set(false);
      return;
    }
    
    const formData = this.registerForm.value;
    try{
      const passwordHash = await hashTextSha256(formData.registerpassword ?? "");
      const answerHash = await hashTextSha256(formData.registerquestionanswer ?? "");

      const response = await fetch("/api/users", { 
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=UTF-8",
        },
        body: JSON.stringify({
          email: formData.registeremail,
          firstname: formData.registerfirstname,
          lastname: formData.registerlastname,
          password: passwordHash,
          question_id: Number(formData.registersecurityquestion),
          answer: answerHash
        })
      });

      if (response.status === 201) {
        await this.router.navigate(['']);
      } else if (!response.ok) {
        const error = await response.json();
        this.failureText.set(error.error ?? "");
      }
    } catch (err) {
      this.failureText.set("Server not reachable: " + err);
    } finally {
      this.isLoading.set(false); 
    }
  } 
  } 


