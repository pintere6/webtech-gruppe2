import { Component, ElementRef, viewChild, signal, output } from "@angular/core";
import { ListItem } from "../util/ListItem";
import { UnixTimeConverterPipe } from "../pipes/unix-time-converter-pipe";

@Component({
  imports: [UnixTimeConverterPipe],
  selector: "app-popup",
  styleUrl: "./popup.css",
  templateUrl: "./popup.html",
})
export class Popup {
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

}
