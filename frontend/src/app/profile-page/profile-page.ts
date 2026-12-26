import { Component, inject, OnInit, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { jwtDecode } from 'jwt-decode';
import { DecodedJWT } from '../util/DecodedToken';

@Component({
  imports: [ReactiveFormsModule],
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

      console.log('User ID:', this.userId);

    } catch (error) {
      localStorage.removeItem('auth_token');
      this.router.navigate(['/']);
    }
  }

}