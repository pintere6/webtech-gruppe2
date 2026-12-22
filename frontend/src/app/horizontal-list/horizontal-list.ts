import { Component, input } from "@angular/core";
import { ListItem } from "../util/ListItem";
import { Popup } from "../popup/popup";

@Component({
  imports: [Popup],
  selector: "app-horizontal-list",
  styleUrl: "./horizontal-list.css",
  templateUrl: "./horizontal-list.html",
})
export class HorizontalList {
  items = input<ListItem[]>([]);
 
}
