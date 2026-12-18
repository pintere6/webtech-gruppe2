import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators, AbstractControl, ValidationErrors, CheckboxControlValueAccessor } from '@angular/forms';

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

  email :string = "";
  questionText :string = "";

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

  checkEmail() {
    const emailControl = this.resetForm.controls.resetemail;
    const email = emailControl.value;
    
    // placeholder condition
    if (email === 'test@email.com') {
      this.showEmailError = false;
      this.questionText = "abcdefg?";
      
      // block changes to email after it's been checked
      emailControl.disable();
      this.emailChecked = true;

      this.resetForm.controls.resetquestionanswer.enable();
      this.resetForm.controls.resetpassword.enable();
      this.resetForm.controls.resetpasswordconfirm.enable();

    } else {
      this.showEmailError = true;

      this.resetForm.controls.resetquestionanswer.disable();
      this.resetForm.controls.resetpassword.disable();
      this.resetForm.controls.resetpasswordconfirm.disable();
    }
  }

  onSubmit() {
    if (this.resetForm.invalid) {
      // specific error messages
      if (this.resetForm.hasError('passwordMismatch')) {
        this.showPasswordError = true;
      }
      return;
    }

    const formData = this.resetForm.getRawValue();

    // placeholder
    alert(`resetemail: ${formData.resetemail}
      resetquestionanswer: ${formData.resetquestionanswer}
      resetpassword: ${formData.resetpassword}
      resetpasswordconfirm: ${formData.resetpasswordconfirm}`
    );

  }

  constructor() {
      this.resetForm.controls.resetquestionanswer.disable();
      this.resetForm.controls.resetpassword.disable();
      this.resetForm.controls.resetpasswordconfirm.disable();
  }

}
