import { Component, input, ElementRef, viewChild, signal } from "@angular/core";

import { ListItem } from "../util/ListItem";

@Component({
  imports: [],
  selector: "app-horizontal-list",
  styleUrl: "./horizontal-list.css",
  templateUrl: "./horizontal-list.html",
})
export class HorizontalList {
  items = input<ListItem[]>([]);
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
  formatUnix(value: number | string | null | undefined): string {
    if (!value) return "";

    const num = Number(value);
    if (Number.isNaN(num)) return "";

    const ms = num < 1e12 ? num * 1000 : num;

    return new Intl.DateTimeFormat("de-AT", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(ms));
  }

}
