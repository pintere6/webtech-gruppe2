import { Component, signal, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';

import { jwtDecode } from 'jwt-decode';

import { DecodedJWT } from '../util/DecodedToken';
import { Service } from '../util/Service';
import { Ticket } from '../util/Ticket';
import { kickOut } from '../util/kick';

import { VariableOwnerSidebar } from './variable-owner-sidebar/variable-owner-sidebar';
import { HorizontalList } from '../horizontal-list/horizontal-list';
import { ListItem } from '../util/ListItem';

@Component({
  imports: [HorizontalList, VariableOwnerSidebar],
  selector: 'app-owner-page',
  styleUrl: './owner-page.css',
  templateUrl: './owner-page.html',
})
export class OwnerPage implements OnInit {
  services = signal<ListItem[]>([]);
  tickets = signal<ListItem[]>([]);
  user = jwtDecode<DecodedJWT>(localStorage['auth_token']);

  private router = inject(Router);

  async fetchServices(): Promise<Service[]> {
    const response = await fetch(`/api/services/owner/${this.user.id}`, {
      headers: { Authorization: `Bearer ${localStorage['auth_token']}` },
    });

    if (response.status === 401) {
      kickOut(this.router);
    }

    const services = await response.json();

    return services;
  }

  async fetchTickets(): Promise<Ticket[]> {
    const response = await fetch(`/api/tickets/assignee/${this.user.id}`, {
      headers: { Authorization: `Bearer ${localStorage['auth_token']}` },
    });

    if (response.status === 401) {
      kickOut(this.router);
    }

    const tickets = await response.json();

    return tickets;
  }

  insertServices(services: Service[]) {
    this.services.set(
      services.map(
        // todo: insert image url once database supports file upload
        (service) =>
          new ListItem(service.name, '', this.user.role, {
            type: 'service',
            value: service,
          }),
      ),
    );
  }

  insertTickets(tickets: Ticket[]) {
    this.tickets.set(
      tickets.map(
        // todo: insert image url once database supports file upload
        (ticket) =>
          new ListItem(ticket.title, '', this.user.role, {
            type: 'ticket',
            value: ticket,
          }),
      ),
    );
  }

  ngOnInit(): void {
    this.fetchServices()
      .then((res) => {
        this.insertServices(res);
      })
      .catch((err) => {
        this.services.set([]); // triggers error text
      });

    this.fetchTickets()
      .then((res) => {
        this.insertTickets(res);
      })
      .catch((err) => {
        this.tickets.set([]);
      });
  }
}
