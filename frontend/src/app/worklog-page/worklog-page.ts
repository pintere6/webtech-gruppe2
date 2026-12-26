import { Component, inject, OnInit, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { Ticket } from "../util/Ticket";
import { kickOut } from "../util/kick";
import { ReactiveFormsModule, FormBuilder, Validators } from "@angular/forms";
import { WorkLog } from "../util/WorkLog";

import { jwtDecode } from "jwt-decode";

import { DecodedJWT } from "../util/DecodedToken";

@Component({
  imports: [ReactiveFormsModule],
  selector: "app-worklog-page",
  styleUrl: "./worklog-page.css",
  templateUrl: "worklog-page.html",
})
export class WorklogPage implements OnInit {
  ticketID: number = -1;
  validTicketID = signal(false);
  ticketData = signal<Ticket | null>(null);
  oldLog: WorkLog = {
    id: NaN,
    ticket_id: NaN,
    time_spent: NaN,
    material: "",
    updated_at: NaN
  };

  user = jwtDecode<DecodedJWT>(localStorage["auth_token"]);
  private fb = inject(FormBuilder);
  private router: Router = inject(Router);

  logForm = this.fb.group({
    hours: ["", [Validators.required]],
    materials: ["", []]
  });

  ngOnInit(): void {
    if (this.user.role !== "SERVICE_OWNER" && this.user.role !== "MANAGER") {
      this.router.navigate(["/dashboard"]);
    }
  }

  private async fetchTicket() {
    const response = await fetch(
      `/api/tickets/${this.ticketID}`,
      {headers: {Authorization: `Bearer ${localStorage["auth_token"]}`}}
    );

    if (response.status === 401) {
      kickOut(this.router);
    }

    if (response.ok) {
      this.validTicketID.set(true);
    } else {
      throw new Error(`failed to fetch ticket: ${response.status}`);
    }

    this.ticketData.set(await response.json());

    if (this.user.role === "SERVICE_OWNER" && this.ticketData()?.assigned_id !== this.user.id) {
      this.router.navigate(["/dashboard"]);
    }
  }

  private async fetchOldLog() {
    const response = await fetch(
      `/api/worklogs/${this.ticketID}`,
      {headers: {Authorization: `Bearer ${localStorage["auth_token"]}`}}
    );

    if (response.status === 401) {
      kickOut(this.router);
    }
    
    if (response.status === 404) {
      throw new Error(
        (await response.json()).error
      );
    }

    this.oldLog = await response.json();
  }

  private fillFormWithOldData() {
    this.logForm.patchValue({
      hours: String(this.oldLog.time_spent),
      materials: this.oldLog.material
    });
  }

  private async createEmptyInitialLog() {
    const response = await fetch(`/api/worklogs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage["auth_token"]}`
      },
      body: JSON.stringify({
        ticketID: this.ticketID,
        timeSpent: 0,
        material: ""
      })
    });

    if (response.status === 403) {
      kickOut(this.router);
    }
  }

  private async updateLog(log: WorkLog) {
    const response = await fetch(`/api/worklogs`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage["auth_token"]}`
      },
      body: JSON.stringify({
        ticketID: log.ticket_id,
        timeSpent: log.time_spent,
        material: log.material
      })
    });

    if (response.status === 403) {
      kickOut(this.router);
    }
  }

  private parseLogBody(): WorkLog {
    const formValues = this.logForm.value;
    
    return {
      id: NaN, // not relevant for fronend
      ticket_id: this.ticketID,
      time_spent: Number(formValues.hours) ?? 0,
      material: formValues.materials ?? "",
      updated_at: NaN, // not relevant for frontend
    };
  }

  async onSubmit() {
    if (this.logForm.invalid) {
      return;
    }

    if (Number.isNaN(this.oldLog.id)) {
      // old log didn't exist, create empty log
      await this.createEmptyInitialLog();
    }

    const parsedLog = this.parseLogBody();
    this.updateLog(parsedLog)
    .then(() => {
      this.router.navigate(["/dashboard"])
    })
  }

  constructor(private route: ActivatedRoute) {
    const paramValue = this.route.snapshot.paramMap.get('ticket');
    const parsed = paramValue === null ? NaN : Number(paramValue);
    
    if (!Number.isSafeInteger(parsed) || parsed <= 0) {
      return;
    }

    this.ticketID = parsed;

    // no .then needed
    this.fetchTicket()
    .catch(error => {
      console.log(error);
    });

    this.fetchOldLog()
    .then(() => {
      this.fillFormWithOldData();
    })
    .catch(err => {
      this.oldLog = {
        id: NaN,
        ticket_id: this.ticketID,
        time_spent: 0,
        material: "",
        updated_at: NaN
      }
      this.fillFormWithOldData();
    })
  }

  toDash() {
    this.router.navigate(["/dashboard"]);
  }
}
