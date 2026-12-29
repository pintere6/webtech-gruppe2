import { Component, inject, OnInit, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators, AbstractControl } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { jwtDecode } from 'jwt-decode';
import { DecodedJWT } from '../util/DecodedToken';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-profile-page',
  styleUrl: './profile-page.css',
  templateUrl: './profile-page.html',
})
export class ProfilePage implements OnInit {

  private fb = inject(FormBuilder);
  private router = inject(Router);

  private userId: number | null = null;
  private token: string | null = null;

  failureText = signal('');
  isLoading = signal(true);

  successText = signal('');
  isSaving = signal(false);

  profileForm = this.fb.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    firstname: ['', [Validators.required, Validators.maxLength(100)]],
    lastname: ['', [Validators.required, Validators.maxLength(100)]],
    country: ['AT', [Validators.required, Validators.minLength(2), Validators.maxLength(2)]],
    province: ['', [Validators.required, Validators.maxLength(100)]],
    plz: [null as number | null, [Validators.required, Validators.min(1)]],
    city: ['', [Validators.required, Validators.maxLength(100)]],
    street: ['', [Validators.required, Validators.maxLength(100)]],
    house_nr: ['', [Validators.required, Validators.maxLength(5)]],
    room_nr: ['', [Validators.maxLength(10)]],
    floor: [null as number | null]
  });

  ngOnInit(): void {

    this.token = localStorage.getItem('auth_token');

    if (!this.token) {
      this.router.navigate(['/']);
      return;
    }

    try {
      const decodedToken = jwtDecode<DecodedJWT>(this.token);

      this.userId = decodedToken.id;

      this.loadProfile();

    } catch (error) {
      localStorage.removeItem('auth_token');
      this.router.navigate(['/']);
    }
  }

  private async loadProfile(): Promise<void> {
    try {
      const response = await fetch(`/api/users/${this.userId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.token}`
        }
      });

      if (response.status === 401) {
        localStorage.removeItem('auth_token');
        this.router.navigate(['/']);
        return;
      }

      if (!response.ok) {
        this.failureText.set('Could not load profile.');
        return;
      }

      const user = await response.json();
      //console.log(user);

      this.profileForm.patchValue({
        email: user.email,
        firstname: user.firstname,
        lastname: user.lastname,
        country: user.address?.country ?? 'AT',
        province: user.address?.province ?? '',
        plz: user.address?.plz ?? null,
        city: user.address?.city ?? '',
        street: user.address?.street ?? '',
        house_nr: user.address?.house_nr ?? '',
        room_nr: user.address?.room_nr ?? '',
        floor: user.address?.floor ?? null
      });

    } catch (error) {
      this.failureText.set('Could not connect to server.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async saveProfile(): Promise<void> {

    this.failureText.set('');
    this.successText.set('');

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    if (this.isSaving() || this.isLoading()) {
      return;
    }

    const profileData = this.profileForm.getRawValue();

    this.isSaving.set(true);

    try {
      const response = await fetch(`/api/users/${this.userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify(profileData)
      });

      if (response.status === 401) {
        localStorage.removeItem('auth_token');
        this.router.navigate(['/']);
        return;
      }

      if (response.status === 409) {
        this.failureText.set('Email already registered!');
        return;
      }

      if (!response.ok) {
        this.failureText.set('Could not update profile.');
        return;
      }

      this.successText.set('Profile successfully updated!');

    } catch (error) {
      this.failureText.set('Could not connect to server.');
    } finally {
      this.isSaving.set(false);
    }
  }

  // field validation and error displaying
  getErrorMessage(control: AbstractControl, fieldName: string): string {

    if (!control.touched) {
      return '';
    }

    if (control.hasError('required')) {
      return `${fieldName} is required.`;
    }

    if (control.hasError('email')) {
      return 'Please enter a valid email address.';
    }

    if (control.hasError('maxlength')) {
      return `${fieldName} must not exceed ${control.getError('maxlength').requiredLength} characters.`;
    }

    if (control.hasError('minlength')) {
      return `${fieldName} must contain at least ${control.getError('minlength').requiredLength} characters.`;
    }

    if (control.hasError('min')) {
      return `${fieldName} must be at least ${control.getError('min').min}.`;
    }

    return '';
  }

}