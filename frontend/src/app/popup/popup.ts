import {
  Component,
  ElementRef,
  viewChild,
  signal,
  output,
  inject,
} from "@angular/core";
import { ListItem } from "../util/ListItem";
import { UnixTimeConverterPipe } from "../pipes/unix-time-converter-pipe";
import { Router } from "@angular/router";
import { jwtDecode } from "jwt-decode";

import { DecodedJWT } from "../util/DecodedToken";
import { kickOut } from "../util/kick";

@Component({
  imports: [UnixTimeConverterPipe],
  selector: "app-popup",
  styleUrl: "./popup.css",
  templateUrl: "./popup.html",
})
export class Popup {
  private router = inject(Router);
  failureText = signal("");
  dialog = viewChild.required<ElementRef<HTMLDialogElement>>("popup");
  selectedItem = signal<(ListItem & { service_category?: any }) | null>(null);
  ticketNotes = viewChild<ElementRef<HTMLTextAreaElement>>("notes");
  showMissingNotes = signal(false);

  async open(item: ListItem) {
    this.dialog().nativeElement.showModal();
    this.selectedItem.set(item);
  }

  private refresh() {
    this.router.navigateByUrl("/", { skipLocationChange: true }).then(() => {
      this.router.navigate(["dashboard"]);
    });
  }

  close() {
    this.dialog().nativeElement.close();
    this.selectedItem.set(null);
  }
  async cancel(item: ListItem, reason: string) {
    this.failureText.set("");
    this.failureText.set("");
    if (!reason.trim()) {
      this.failureText.set("Please enter a reason for closing!");
      this.failureText.set("Please enter a reason for closing!");
      return;
    }
    try {
      const response = await fetch(
        `/api/tickets/${item.data?.value.id}/CLOSED`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage["auth_token"]}`,
          },
          body: JSON.stringify({
            notes: reason,
          }),
        },
      );

      if (response.status === 401) {
        kickOut(this.router);
      }
    } catch (error) {
      console.log(error);
    } finally {
      this.close();
      // location.reload();
      this.router.navigateByUrl("/", { skipLocationChange: true }).then(() => {
        this.router.navigate(["dashboard"]);
      });
      this.refresh();
    }
  }
  async history(ticket_id: number, title: string) {
    await this.router.navigate(["history"], {
      state: { ticket_id, title },
    });
  }

  async createTicket(service_id: number, name: string) {
    await this.router.navigate(["createTicket"], {
      state: { service_id, name },
    });
  }
  private readTicketNotes() {
    return this.ticketNotes()?.nativeElement.value ?? "";
  }

  private async removeAssignee() {
    const item = this.selectedItem();

    if (!item || item.data?.type !== "ticket") {
      throw new Error("Not a ticket");
    }

    const ticketID = item.data.value.id;

    const response = await fetch(`/api/tickets/assignee/${ticketID}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage["auth_token"]}`,
      },
    });

    if (response.status === 401) {
      kickOut(this.router);
    }
  }

  private async submitTicketStateChange(newState: string) {
    const item = this.selectedItem();

    if (!item || item.data?.type !== "ticket") {
      throw new Error("Not a ticket");
    }

    const ticketID = item.data.value.id;

    const notes = this.readTicketNotes().trim();
    if (notes.length <= 0) {
      this.showMissingNotes.set(true);
      throw new Error("Missing notes");
    }
    this.showMissingNotes.set(false);

    const response = await fetch(`/api/tickets/${ticketID}/${newState}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage["auth_token"]}`,
      },
      body: JSON.stringify({
        notes: notes,
      }),
    });

    if (response.status === 401) {
      kickOut(this.router);
    }

    if (!response.ok) {
      throw new Error("State change failed");
    }
  }

  ticketStart() {
    this.submitTicketStateChange("IN_PROGRESS").then((res) => {
      this.refresh();
    });
  }
  ticketHold() {
    this.submitTicketStateChange("ON_HOLD").then((res) => {
      this.refresh();
    });
  }
  ticketResolve() {
    this.submitTicketStateChange("RESOLVED").then((res) => {
      this.refresh();
    });
  }
  ticketReject() {
    this.submitTicketStateChange("NEW").then((res) => {
      this.removeAssignee();
      this.refresh();
    });
  }
  ticketResume() {
    this.submitTicketStateChange("IN_PROGRESS").then((res) => {
      this.refresh();
    });
  }
  ticketReopen() {
    this.submitTicketStateChange("IN_PROGRESS").then((res) => {
      this.refresh();
    });
  }

  viewLog() {
    const item = this.selectedItem();
    const ticketID = item?.data?.value.id;

    this.router.navigate([`/worklog/${ticketID}`]);
  }
}
