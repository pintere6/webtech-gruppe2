import { Component, signal, OnInit } from "@angular/core";
import { HorizontalList } from "../horizontal-list/horizontal-list";
import { ListItem } from "../util/ListItem";

import { jwtDecode } from "jwt-decode";

import { DecodedJWT } from "../util/DecodedToken";
import { Service } from "../util/Service";
import { Ticket } from "../util/Ticket";
import { VariableOwnerSidebar } from "./variable-owner-sidebar/variable-owner-sidebar";

@Component({
  imports: [HorizontalList, VariableOwnerSidebar],
  selector: "app-owner-page",
  styleUrl: "./owner-page.css",
  templateUrl: "./owner-page.html",
})
export class OwnerPage implements OnInit {
  services = signal<ListItem[]>([]);
  tickets = signal<ListItem[]>([]);
  userID = jwtDecode<DecodedJWT>(localStorage["auth_token"]).id;

  async fetchServices() :Promise<Service[]> {
    const response = await fetch(
      `/api/services/owner/${this.userID}`,
      {headers: {Authorization: `Bearer ${localStorage["auth_token"]}`}}
    );
    const services = await response.json();
    return services;
  }

  async fetchTickets() :Promise<Ticket[]> {
    const response = await fetch(
      `/api/tickets/owner/${this.userID}`,
      {headers: {Authorization: `Bearer ${localStorage["auth_token"]}`}}
    );
    const tickets = await response.json();
    return tickets;
  }

  insertServices(services :Service[]) {
    this.services.set(services.map(
      // todo: insert image url once database supports file upload
      service => new ListItem(service.name, "")
    ));
  }

  insertTickets(tickets :Ticket[]) {
    this.tickets.set(tickets.map(
      // todo: insert image url once database supports file upload
      ticket => new ListItem(ticket.title, "")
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
