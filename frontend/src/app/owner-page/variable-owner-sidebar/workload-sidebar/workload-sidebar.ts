import { Component, signal, OnInit } from '@angular/core';

import { jwtDecode } from "jwt-decode";

import { DecodedJWT } from "../../../util/DecodedToken";

class Statistic {
  status :TicketStatus;
  ticket_count :number;
  constructor(status :TicketStatus, ticket_count :number) {
    this.status = status;
    this.ticket_count = ticket_count;
  }
}

type TicketStatus = 
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "ON_HOLD"
  | "RESOLVED"
  | "CLOSED";

@Component({
  imports: [],
  selector: "app-workload-sidebar",
  styleUrl: "./workload-sidebar.css",
  templateUrl: "workload-sidebar.html",
})
export class WorkloadSidebar implements OnInit {
  statistics = {
    ASSIGNED: signal(0),
    IN_PROGRESS: signal(0),
    ON_HOLD: signal(0),
    RESOLVED: signal(0),
    CLOSED: signal(0)
  };

  user = jwtDecode<DecodedJWT>(localStorage["auth_token"]);

  ngOnInit(): void {
    this.refresh();
  }

  async fetchStatistics() :Promise<Statistic[]> {
    const response = await fetch(
      `/api/tickets/workload/${this.user.id}`,
      {headers: {Authorization: `Bearer ${localStorage["auth_token"]}`}}
    );
    const statistics = await response.json();
    return statistics;
  }

  refresh() {
    this.fetchStatistics()
    .then((response :Statistic[]) => {
      
      for (let stat of response) {
        this.statistics[stat.status].set(stat.ticket_count);
      }

    })
    .catch(error => {
      // todo: replace with proper error text
      alert("Failed to fetch statistics");
    })
  }
}
