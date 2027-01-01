import {
  Component,
  inject,
  signal,
  ElementRef,
  viewChild,
} from '@angular/core';
import { Ticket } from '../../util/Ticket';
import { FormsModule } from '@angular/forms';
import { kickOut } from '../../util/kick';
import { Router } from '@angular/router';

@Component({
  imports: [FormsModule],
  selector: 'app-rating',
  styleUrl: './rating.css',
  templateUrl: './rating.html',
})
export class Rating {
  router = inject(Router);
  stars = [5, 4, 3, 2, 1];
  failureText = signal('');
  dialog = viewChild.required<ElementRef<HTMLDialogElement>>('rating');
  selectedItem = signal<Ticket | null>(null);
  selectedRating = signal(0);
  message = viewChild<ElementRef<HTMLTextAreaElement>>('notes');
  ratingS = signal<{ message: string; rating: number }>({
    message: '',
    rating: 0,
  });
  async open(ticket: Ticket) {
    this.selectedItem.set(ticket);
    this.dialog().nativeElement.showModal();
    const rating = await this.getRating();
    if (rating) {
      this.ratingS.set(rating);
      this.selectedRating.set(this.ratingS().rating);
      const messageEl = this.message();
      if (messageEl) {
        messageEl.nativeElement.value = this.ratingS().message;
      }
    }
  }
  async getRating() {
    this.failureText.set('');
    try {
      const response = await fetch(
        `/api/ratings/${this.selectedItem()?.service_id}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage['auth_token']}`,
          },
        },
      );

      if (response.status === 401) {
        return kickOut(this.router);
      }
      const rating = await response.json();
      return rating;
    } catch (error) {
      console.log(error);
    }
  }

  async submitRating() {
    this.failureText.set('');
    if (!this.message()?.nativeElement.value.trim()) {
      this.failureText.set('Please enter a review for rating!');
      return;
    }
    try {
      const response = await fetch(
        `/api/ratings/${this.selectedItem()?.service_id}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage['auth_token']}`,
          },
          body: JSON.stringify({
            message: this.message()?.nativeElement.value,
            rating: this.selectedRating,
            clientID: this.selectedItem()?.client_id,
            serviceID: this.selectedItem()?.service_id,
          }),
        },
      );

      if (response.status === 401) {
        return kickOut(this.router);
      }
      if (response.status === 409) {
        const error = await response.json();
        return this.failureText.set(error.error);
      }
      this.close();
    } catch (error) {
      console.log(error);
    }
  }
  async updateRating() {

  }
  close() {
    this.dialog().nativeElement.close();
  }
}
