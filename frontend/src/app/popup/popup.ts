import { Component, ElementRef, viewChild, signal, output, inject } from "@angular/core";
import { ListItem } from "../util/ListItem";
import { UnixTimeConverterPipe } from "../pipes/unix-time-converter-pipe";
import { Router } from "@angular/router";



@Component({
  imports: [UnixTimeConverterPipe],
  selector: "app-popup",
  styleUrl: "./popup.css",
  templateUrl: "./popup.html",
})
export class Popup {
  private router = inject(Router);
  dialog = viewChild.required<ElementRef<HTMLDialogElement>>("popup");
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
    if (!reason.trim()) {
      return;
    }
    try {
      await fetch(`/api/tickets/${item.data?.value.id}/CLOSED`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage["auth_token"]}`
        },
        body: JSON.stringify({
          notes: reason
        })
      });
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


}
