import { Component, input, ElementRef, viewChild } from "@angular/core";

import { ListItem } from "../util/ListItem";

@Component({
  imports: [],
  selector: "app-horizontal-list",
  styleUrl: "./horizontal-list.css",
  templateUrl: "./horizontal-list.html",
})
export class HorizontalList {
  items = input<ListItem[]>([]);
    dialog = viewChild.required<ElementRef<HTMLDialogElement>>('popup');
    open() {
    this.dialog().nativeElement.showModal();
  }

  close() {
    this.dialog().nativeElement.close();
  }
}
