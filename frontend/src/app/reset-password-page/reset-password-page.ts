import { Component, inject, signal } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import {
  ReactiveFormsModule,
  FormBuilder,
  Validators,
  AbstractControl,
  ValidationErrors,
} from "@angular/forms";

import { hashTextSha256 } from "../util/sha256";
import { emailError } from "@angular/forms/signals";

function passwordMatchValidator(
  group: AbstractControl,
): ValidationErrors | null {
  const password = group.get("resetpassword")?.value;
  const confirm = group.get("resetpasswordconfirm")?.value;

  if (!password || !confirm || password === confirm) {
    return null;
  }

  return { passwordMismatch: true };
}

@Component({
  imports: [RouterLink, ReactiveFormsModule],
  selector: "app-reset-password-page",
  styleUrl: "../login-page/login-page.css",
  templateUrl: "./reset-password-page.html",
})
export class ResetPasswordPage {
  private fb = inject(FormBuilder);
  private router = inject(Router);

  fromProfile = history.state?.fromProfile ?? false;

  userId: number | null = null;
  questionId: number | null = null;
  questionText: string = "";
  failureText = signal("");

  emailChecked = signal(false);
  showEmailError = signal(false);
  showAnswerError = signal(false);
  showPasswordError = signal(false);
  isLoading = signal(false);

  resetForm = this.fb.group(
    {
      resetemail: ["", [Validators.required, Validators.email]],
      resetquestionanswer: ["", [Validators.required]],
      resetpassword: ["", [Validators.required, Validators.minLength(8)]],
      resetpasswordconfirm: [
        "",
        [Validators.required, Validators.minLength(8)],
      ],
    },
    {
      validators: passwordMatchValidator,
    },
  );

  constructor() {
    this.resetForm.controls.resetquestionanswer.disable();
    this.resetForm.controls.resetpassword.disable();
    this.resetForm.controls.resetpasswordconfirm.disable();
  }

  async checkEmail() {
    const emailControl = this.resetForm.controls.resetemail;
    const email = emailControl.value;

    if (emailControl.invalid || !email) {
      this.showEmailError.set(true);
      return;
    }

    try {
      const response = await fetch(
        `/api/users/security-question?email=${encodeURIComponent(email)}`,
      );

      if (!response.ok) {
        this.showEmailError.set(true);
        return;
      }

      const data = await response.json();
      this.userId = Number(data.user_id);
      this.questionId = Number(data.question_id);
      this.questionText = data.question_text;

      this.showEmailError.set(false);
      emailControl.disable();
      this.emailChecked.set(true);

      this.resetForm.controls.resetquestionanswer.enable();
      this.resetForm.controls.resetpassword.enable();
      this.resetForm.controls.resetpasswordconfirm.enable();
    } catch (err) {
      this.showEmailError.set(true);
    }
  }

  async onSubmit() {
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.failureText.set("");
    this.showAnswerError.set(false);
    this.showPasswordError.set(false);

    if (this.resetForm.invalid || !this.userId || !this.questionId) {
      if (this.resetForm.hasError("passwordMismatch")) {
        this.showPasswordError.set(true);
      } else {
        this.failureText.set("Password is to short");
      }
      this.isLoading.set(false);
      return;
    }

    const formData = this.resetForm.getRawValue();

    try {
      const passwordHash = await hashTextSha256(formData.resetpassword ?? "");
      const answerHash = await hashTextSha256(
        formData.resetquestionanswer ?? "",
      );

      const response = await fetch(`/api/users/${this.userId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json; charset=UTF-8",
        },
        body: JSON.stringify({
          question_id: this.questionId,
          answer: answerHash,
          newPassword: passwordHash,
        }),
      });

      if (response.status === 200) {
        await this.router.navigate([""]);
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
