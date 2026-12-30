import { Component, input } from '@angular/core';
import { UnixTimeConverterPipe } from '../../../../pipes/unix-time-converter-pipe';

export interface NewsEntry {
  ticket_name: string;
  new_status: string;
  notes: string;
  updated_at: number;
}

@Component({
  imports: [UnixTimeConverterPipe],
  selector: 'app-inbox-list',
  styleUrl: './inbox-list.css',
  templateUrl: 'inbox-list.html',
})
export class InboxList {
  entries = input<NewsEntry[]>([]);
}
