import { Component, OnInit, signal } from '@angular/core';
import { InboxList, NewsEntry } from './inbox-list/inbox-list';

import { jwtDecode } from "jwt-decode";

import { DecodedJWT } from "../../../util/DecodedToken";

@Component({
  imports: [InboxList],
  selector: "app-inbox-sidebar",
  styleUrl: "./inbox-sidebar.css",
  templateUrl: "./inbox-sidebar.html",
})
export class InboxSidebar implements OnInit {
  entries = signal<NewsEntry[]>([]);
  user = jwtDecode<DecodedJWT>(localStorage["auth_token"]);

  async fetchNews() :Promise<NewsEntry[]>{
    const response = await fetch(
      `/api/tickets/news/${this.user.id}/20`,
      {headers: {Authorization: `Bearer ${localStorage["auth_token"]}`}}
    );
    const entries = await response.json();
    return entries;
  }

  refresh() {
    this.fetchNews()
    .then(news => {
      this.entries.set(news);
    })
    .catch(error => {
      alert("failed to fetch news from backend");
    })
  }

  ngOnInit(): void {
    this.refresh();
  }
}
