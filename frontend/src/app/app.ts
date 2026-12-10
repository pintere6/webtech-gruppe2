import {Component} from '@angular/core';
import {RouterLink, RouterOutlet} from '@angular/router';
@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
template: `
    <main>
      <a [routerLink]="['/']">
        <header class="brand-name">
          <img class="brand-logo" src="/public/logo.svg" alt="logo" aria-hidden="true" />
        </header>
      </a>
      <section class="content">
        <router-outlet />
      </section>
    </main>
  `, styleUrl: './app.css',
})
export class App {
  title = 'homes';
  users = [];

  ngOnInit(): void {
    void this.getAllUsers();
  }

  async getAllUsers() {
const res = await fetch('/api/users');
console.log(res)

if (!res.ok) {
  throw new Error(`HTTP ${res.status}: ${res}`);
}

this.users = await res.json();

    console.log(this.users);
    return this.users;
  }
}
