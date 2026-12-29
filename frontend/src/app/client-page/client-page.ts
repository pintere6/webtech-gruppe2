import { Component, signal, OnInit, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";

import { jwtDecode } from "jwt-decode";
import { kickOut } from "../util/kick";

import { DecodedJWT } from "../util/DecodedToken";
import { Service } from "../util/Service";
import { Ticket } from "../util/Ticket";
import { HorizontalList } from "../horizontal-list/horizontal-list";
import { ListItem } from "../util/ListItem";
import { Filter } from "../filter/filter";

@Component({
  imports: [HorizontalList, Filter, FormsModule],
  selector: 'app-client-page',
  styleUrl: '../app.css',
  templateUrl: './client-page.html',
})
export class ClientPage implements OnInit {
  services = signal<ListItem[]>([]);
  tickets = signal<ListItem[]>([]);
  categories = signal<{ id: number; title: string }[]>([]);
  priorities = signal<{id: number, value: string}[]>([]);
  states = signal<{id: number, value: string}[]>([]);
  searchS = "";
  category = "";
  minRating = "";
  minPrice = "";
  maxPrice = "";
  available = true;
  coverage = "";
  searchT = "";
  priority = "";
  state = "";
  serviceName = "";
  user = jwtDecode<DecodedJWT>(localStorage["auth_token"]);
  failureText = signal("");
  private router = inject(Router);

  async fetchServices(): Promise<Service[]> {
    const params = new URLSearchParams();
    if (this.searchS.trim()) params.set("search", this.searchS.trim());
    if (this.category) params.set("category", this.category);
    if (this.minRating) params.set("rating", this.minRating);
    if (this.minPrice) params.set("minPrice", this.minPrice);
    if (this.maxPrice) params.set("maxPrice", this.maxPrice);
    if(this.available==false) {
      params.set("available", "true")
    };

    const query = params.toString();
    const response = await fetch(
      `/api/services${query ? `?${query}` : ""}`,
      { headers: { Authorization: `Bearer ${localStorage["auth_token"]}` } }
    );

    if (response.status === 401) {
      kickOut(this.router);
    }

    const services = await response.json();

    return services;
  }

  async fetchCategories(): Promise<{ id: number; title: string }[]> {
    const response = await fetch("/api/services/categories", {
      headers: { Authorization: `Bearer ${localStorage["auth_token"]}` }
    });
    if (response.status === 401) kickOut(this.router);
    return await response.json();
  }
  async fetchPriorities(): Promise<{ priorities: { id: number; value: string }[] }> {
    const response = await fetch("/api/priorities", {
      headers: { Authorization: `Bearer ${localStorage["auth_token"]}` }
    });
    if (response.status === 401) kickOut(this.router);
    return await response.json();
  }
  async fetchStates(): Promise<{ states: { id: number; value: string }[] }> {
    const response = await fetch("/api/states", {
      headers: { Authorization: `Bearer ${localStorage["auth_token"]}` }
    });
    if (response.status === 401) kickOut(this.router);
    return await response.json();
  }

  applyServiceFilters(): void {
    this.fetchServices()
      .then(res => this.insertServices(res))
      .catch(() => this.failureText.set("Failed to filter services"));
  }
  resetServiceFilters() {
    this.category = "";
    this.searchS = "";
    this.minRating = "";
    this.minPrice = ""; 
    this.maxPrice = ""; 
    this.available = true;
    this.applyServiceFilters();
}

applyTicketFilters(): void {
    this.fetchTickets()
      .then(res => this.insertTickets(res))
      .catch(() => this.failureText.set("Failed to filter tickets"));
  }
  async fetchTickets(): Promise<Ticket[]> {
    const params = new URLSearchParams();
    if (this.searchT.trim()) params.set("search", this.searchT.trim());
    if (this.priority) params.set("priority", this.priority);
    if (this.state) params.set("state", this.state);
    const query = params.toString();
    const response = await fetch(
      `/api/tickets/client/${this.user.id}${query ? `?${query}` : ""}`,
      { headers: { Authorization: `Bearer ${localStorage["auth_token"]}` } }
    );

    if (response.status === 401) {
      kickOut(this.router);
    }

    const tickets = await response.json();

    return tickets;
  }
resetTicketFilters() {
    this.priority = "";
    this.searchT = "";
    this.serviceName = "";
    this.state = ""; 
  
    this.applyTicketFilters();
}
  insertServices(services: Service[]) {
    this.services.set(services.map(
      // todo: insert image url once database supports file upload
      service => new ListItem(service.name, "", this.user.role, { type: 'service', value: service })
    ));
  }

  insertTickets(tickets: Ticket[]) {
    this.tickets.set(tickets.map(
      // todo: insert image url once database supports file upload
      ticket => new ListItem(ticket.title, "", this.user.role, { type: "ticket", value: ticket })
    ));
  }


  ngOnInit(): void {
    this.fetchCategories()
      .then(res => this.categories.set(res))
      .catch(() => this.failureText.set("Failed to fetch service categories"));
      this.fetchPriorities()
      .then(res => this.priorities.set(res.priorities))
      .catch(() => this.failureText.set("Failed to fetch priorities"));
      this.fetchStates()
      .then(res => this.states.set(res.states))
      .catch(() => this.failureText.set("Failed to fetch states"));

    this.fetchServices()
      .then(res => {
        this.insertServices(res);
      })
      .catch(err => {
        this.failureText.set("Failed to fetch services");
      });

    this.fetchTickets()
      .then(res => {
        this.insertTickets(res);
      })
      .catch(err => {
        this.failureText.set("Failed to fetch tickets");
      });
  }
}
