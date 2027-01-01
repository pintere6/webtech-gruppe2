import { Component, inject, signal,  ElementRef,
  viewChild } from '@angular/core';
  import{Ticket} from '../../util/Ticket'
import { FormsModule } from '@angular/forms';
import { kickOut } from '../../util/kick';
import { Router } from '@angular/router';

@Component({
  imports: [FormsModule],
  selector: 'app-rating',
  styleUrl: './rating.css',
  templateUrl:'./rating.html' ,
})
export class Rating {
  router = inject(Router);
  stars = [5,4,3,2,1];
  failureText = signal('');
  dialog = viewChild.required<ElementRef<HTMLDialogElement>>('rating');
  selectedItem = signal<(Ticket) | null>(null);
    selectedRating: number = 0;
  message = viewChild<ElementRef<HTMLTextAreaElement>>('notes');

  async open(ticket: Ticket) {
    this.selectedItem.set(ticket);
    this.dialog().nativeElement.showModal();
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
      if(response.status === 409) {
        const error = await response.json();
        return this.failureText.set(error.error)
      }
      this.close();
    } catch (error) {
      console.log(error);
    } 
  }
  close() {
    this.dialog().nativeElement.close();
  }
}
