import { Component, signal, OnInit } from "@angular/core";
import { HorizontalList } from "../horizontal-list/horizontal-list";
import { ListItem } from "../util/ListItem";

import { jwtDecode } from "jwt-decode";

import { DecodedJWT } from "../util/DecodedToken";
import { Service } from "../util/Service";
import { Ticket } from "../util/Ticket";
@Component({
  imports: [HorizontalList],
  selector: 'app-client-page',
  styleUrl: '../app.css',
  templateUrl: './client-page.html',
})
export class ClientPage implements OnInit {
 services = signal<ListItem[]>([]);
  tickets = signal<ListItem[]>([]);
  user = jwtDecode<DecodedJWT>(localStorage["auth_token"]);
  failureText = signal("");
  async fetchServices() :Promise<Service[]> {
    const response = await fetch(
      `/api/services`,
      {headers: {Authorization: `Bearer ${localStorage["auth_token"]}`}}
    );
   
    const services = await response.json();
    console.log(services);
    return services;
  }

  async fetchTickets() :Promise<Ticket[]> {
    const response = await fetch(
      `/api/tickets/client/${this.user.id}`,
      {headers: {Authorization: `Bearer ${localStorage["auth_token"]}`}}
    );
    const tickets = await response.json();
    return tickets;
  }

  insertServices(services :Service[]) {
    this.services.set(services.map(
      // todo: insert image url once database supports file upload
      service => new ListItem(service.name, "",  this.user.role, { type: 'service', value: service })
    ));
  }

  insertTickets(tickets :Ticket[]) {
    this.tickets.set(tickets.map(
      // todo: insert image url once database supports file upload
      ticket => new ListItem(ticket.title, "",  this.user.role, { type: "ticket", value: ticket })
    ));
  }
  

  ngOnInit(): void {
    this.fetchServices()
    .then(res => {
      this.insertServices(res);
    })
    .catch(err => {
      // todo: replace with proper error text
      alert("Failed to fetch services");
    });

    this.fetchTickets()
    .then(res => {
      this.insertTickets(res);
    })
    .catch(err => {
      // todo: replace with proper error text
      alert("Failed to fetch tickets");
    })
  }
}
