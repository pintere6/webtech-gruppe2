import {
  Component,
  ElementRef,
  viewChild,
  signal,
  output,
  inject,
} from '@angular/core';
import { ListItem } from '../util/ListItem';
import { UnixTimeConverterPipe } from '../pipes/unix-time-converter-pipe';
import { Router } from '@angular/router';

import { kickOut } from '../util/kick';

@Component({
  imports: [UnixTimeConverterPipe],
  selector: 'app-popup',
  styleUrl: './popup.css',
  templateUrl: './popup.html',
})
export class Popup {
  private router = inject(Router);
  failureText = signal('');
  dialog = viewChild.required<ElementRef<HTMLDialogElement>>('popup');
  selectedItem = signal<(ListItem & { service_category?: any }) | null>(null);
  async open(item: ListItem) {
    this.dialog().nativeElement.showModal();
    this.selectedItem.set(item);
  }

  close() {
    this.dialog().nativeElement.close();
    this.selectedItem.set(null);
  }
  async cancel(item: ListItem, reason: string) {
    this.failureText.set('');
    if (!reason.trim()) {
      this.failureText.set('Please enter a reason for closing!');
      return;
    }
    try {
      const response = await fetch(
        `/api/tickets/${item.data?.value.id}/CLOSED`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage['auth_token']}`,
          },
          body: JSON.stringify({
            notes: reason,
          }),
        },
      );

      if (response.status === 401) {
        kickOut(this.router);
      }
    } catch (error) {
      console.log(error);
    } finally {
      this.close();
      // location.reload();
      this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
        this.router.navigate(['dashboard']);
      });
    }
  }
  async history(id: number, title: string) {
    await this.router.navigate(['history'], {
      state: { id, title },
    });
  }

  async createTicket(service_id: number) {
    await this.router.navigate(['createTicket'], {
      state: { service_id },
    });
  }
}
