import { Component, OnInit, inject } from "@angular/core";
import { Router } from "@angular/router";
import { kickOut } from "../util/kick";


export interface TicketHistory {
  id: number;
  changed_by: number;
  old_status: string;
  new_status: string;
  notes: string;

}
@Component({
  imports: [],
  selector: "app-history",
  styleUrl: "./history.css",
  templateUrl: "./history.html",
})
export class History implements OnInit {
  id = history.state?.id;
  ticketHistory = [];
  private router = inject(Router);
  async fetchHistory(): Promise<TicketHistory[]> {
    const response = await fetch(
      `/api/tickets/history/${this.id}`,
      { headers: { Authorization: `Bearer ${localStorage["auth_token"]}` } }
    );

    if (response.status === 401) {
      kickOut(this.router);
    }

    const services = await response.json();

    return services;
  }
  ngOnInit(): void {
    // this.fetchHistory().then();
  }


}
