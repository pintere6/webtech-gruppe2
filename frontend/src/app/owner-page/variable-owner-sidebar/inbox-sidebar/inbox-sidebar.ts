import { Component, OnInit, signal } from '@angular/core';
import { InboxList, NewsEntry } from './inbox-list/inbox-list';

@Component({
  imports: [InboxList],
  selector: "app-inbox-sidebar",
  styleUrl: "./inbox-sidebar.css",
  templateUrl: "./inbox-sidebar.html",
})
export class InboxSidebar implements OnInit {
  entries = signal<NewsEntry[]>([]);

  refresh() {

  }

  ngOnInit(): void {
    this.refresh();
  }
}
