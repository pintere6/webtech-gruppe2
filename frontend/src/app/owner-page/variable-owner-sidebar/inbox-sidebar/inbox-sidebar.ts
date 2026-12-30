import { Component, OnInit, signal, inject } from '@angular/core';
import { Router } from '@angular/router';

import { jwtDecode } from 'jwt-decode';

import { DecodedJWT } from '../../../util/DecodedToken';
import { kickOut } from '../../../util/kick';

import { InboxList, NewsEntry } from './inbox-list/inbox-list';

@Component({
  imports: [InboxList],
  selector: 'app-inbox-sidebar',
  styleUrl: './inbox-sidebar.css',
  templateUrl: './inbox-sidebar.html',
})
export class InboxSidebar implements OnInit {
  entries = signal<NewsEntry[]>([]);
  user = jwtDecode<DecodedJWT>(localStorage['auth_token']);

  private router = inject(Router);

  async fetchNews(): Promise<NewsEntry[]> {
    const response = await fetch(`/api/tickets/news/${this.user.id}/20`, {
      headers: { Authorization: `Bearer ${localStorage['auth_token']}` },
    });

    if (response.status === 401) {
      kickOut(this.router);
    }

    const entries = await response.json();
    console.log(entries)

    return entries;
  }

  refresh() {
    this.fetchNews()
      .then((news) => {
        this.entries.set(news);
      })
      .catch((error) => {
        this.entries.set([]);
      });
  }

  ngOnInit(): void {
    this.refresh();
  }
}
