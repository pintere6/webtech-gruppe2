import { Component, OnInit, inject, signal } from "@angular/core";
import { UnixTimeConverterPipe } from "../pipes/unix-time-converter-pipe";
import { Router } from "@angular/router";
import { kickOut } from "../util/kick";
import { TicketHistory } from "../util/TicketHistory";



@Component({
  imports: [UnixTimeConverterPipe],
  selector: "app-history",
  styleUrl: "./history.css",
  templateUrl: "./history.html",
})
export class History implements OnInit {
  id = history.state?.id;
  ticketHistory = signal<TicketHistory[]>([]);
  title = history.state?.title;


  private router = inject(Router);
  async fetchHistory(): Promise<TicketHistory[]> {
    const response = await fetch(
      `/api/tickets/history/${this.id}`,
      { headers: { Authorization: `Bearer ${localStorage["auth_token"]}` } }
    );

    if (response.status === 401) {
      kickOut(this.router);
    }

    const history = await response.json();
    return history;
  }
  ngOnInit(): void {
    this.fetchHistory()
      .then(res => {
        this.ticketHistory.set(res);
      })
      .catch(err => {
        // todo: replace with proper error text
        alert("Failed to fetch history");
      });

  }
  back() {
    this.router.navigate(["dashboard"]);

  }


}
