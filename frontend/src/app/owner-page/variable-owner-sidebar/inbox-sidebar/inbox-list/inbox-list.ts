import { Component, input } from '@angular/core';
import { UnixTimeConverterPipe } from '../../../../pipes/unix-time-converter-pipe';

export interface NewsEntry {
  ticketName :string;
  newStatus :string;
  notes :string;
  updatedAt :number;
}

@Component({
  imports: [UnixTimeConverterPipe],
  selector: "app-inbox-list",
  styleUrl: "./inbox-list.css",
  templateUrl: "inbox-list.html",
})
export class InboxList {
  entries = input<NewsEntry[]>([]);
}
