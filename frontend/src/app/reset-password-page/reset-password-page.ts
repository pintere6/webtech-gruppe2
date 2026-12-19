import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators, AbstractControl, ValidationErrors } from '@angular/forms';

import { hashTextSha256 } from '../util/sha256';

function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get("resetpassword")?.value;
  const confirm = group.get("resetpasswordconfirm")?.value;

  if (!password || !confirm || password === confirm) {
    return null;
  }

  return { passwordMismatch: true };
}

@Component({
  imports: [RouterLink, ReactiveFormsModule],
  selector: 'app-reset-password-page',
  styleUrl: '../login-page/login-page.css',
  templateUrl: './reset-password-page.html',
})
export class ResetPasswordPage {

  private fb = inject(FormBuilder);
  private router = inject(Router);

  userId: number | null = null;
  questionId :number | null = null;
  questionText :string = "";
  failureText :string = "";

  emailChecked :boolean = false;
  showEmailError :boolean = false;
  showAnswerError :boolean = false;
  showPasswordError :boolean = false;

  resetForm = this.fb.group({
    resetemail: ['', [Validators.required, Validators.email]],
    resetquestionanswer: ['', [Validators.required]],
    resetpassword: ['', [Validators.required]],
    resetpasswordconfirm: ['', [Validators.required]]
  }, {
    validators: passwordMatchValidator
  });

  constructor() {
    this.resetForm.controls.resetquestionanswer.disable();
    this.resetForm.controls.resetpassword.disable();
    this.resetForm.controls.resetpasswordconfirm.disable();
  }

  async checkEmail() {
    const emailControl = this.resetForm.controls.resetemail;
    const email = emailControl.value;

    if (emailControl.invalid || !email) {
      this.showEmailError = true;
      return;
    }

    try {
      const response = await fetch(`/api/users/security-question?email=${encodeURIComponent(email)}`);

    

      const data = await response.json();
      this.userId = Number(data.user_id);
      this.questionId = Number(data.question_id);
      this.questionText = data.question_text;

      this.showEmailError = false;
      emailControl.disable();
      this.emailChecked = true;

      this.resetForm.controls.resetquestionanswer.enable();
      this.resetForm.controls.resetpassword.enable();
      this.resetForm.controls.resetpasswordconfirm.enable();

    } catch (err) {
      this.showEmailError = true;
    }
  }

  async onSubmit() {
    this.failureText = "";
    this.showAnswerError = false;
    this.showPasswordError = false;

    if (this.resetForm.invalid || !this.userId || !this.questionId) {
      if (this.resetForm.hasError('passwordMismatch')) {
        this.showPasswordError = true;
      }
      return;
    }

    const formData = this.resetForm.getRawValue();

    try {
      const passwordHash = await hashTextSha256(formData.resetpassword ?? "");
      const answerHash = await hashTextSha256(formData.resetquestionanswer ?? "");

      const response = await fetch(`/api/users/${this.userId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json; charset=UTF-8",
        },
        body: JSON.stringify({
          question_id: this.questionId,
          answer: answerHash,
          newPassword: passwordHash
        }),
      });

      if (response.status === 200) {
        await this.router.navigate(['']);
      }
    } catch (err) {
      this.failureText = "Server not reachable: " + err;
    }
  }
}
