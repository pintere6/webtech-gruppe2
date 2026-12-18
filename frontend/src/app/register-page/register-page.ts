import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators, AbstractControl, ValidationErrors } from '@angular/forms';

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
  
  questions: string[] = [];
  failureText: string = "";

  registerForm = this.fb.group({
    registeremail: ['', [Validators.required, Validators.email]],
    registerpassword: ['', [Validators.required]],
    registerpasswordconfirm: ['', [Validators.required]],
    registersecurityquestion: ['', [Validators.required]],
    registerquestionanswer: ['', [Validators.required]]
  }, {
    validators: passwordMatchValidator
  });


  ngOnInit() :void {
    this.getQuestions()
    .then(response => {
      this.questions = response;
    })
    .catch(err => {
      alert("error: " + err);
    })
  }

  async getQuestions() {
    // placeholder
    return ["test", "test2", "test3"];
  }

  onSubmit() {
    if (this.registerForm.invalid) {
      // specific error messages
      if (this.registerForm.hasError('passwordMismatch')) {
        this.failureText = "Passwords do not match";
      } else {
        this.failureText = "Please enter valid values";
      }
      return;
    }
    
    const formData = this.registerForm.value;
    
    // placeholder
    alert(`registermail: ${formData.registeremail}
      registerpassword: ${formData.registerpassword}
      registerpasswordconfirm: ${formData.registerpasswordconfirm}
      registersecurityquestion: ${formData.registersecurityquestion}
      registerquestionanswer: ${formData.registerquestionanswer}`
    );
  }

}
