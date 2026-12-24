import { Component, ElementRef, viewChild, signal, output, inject } from "@angular/core";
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
  user = jwtDecode<DecodedJWT>(localStorage["auth_token"]);
  
  async open(item: ListItem) {
    this.dialog().nativeElement.showModal();
    this.selectedItem.set(item);
  }

  private refresh() {
    this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
      this.router.navigate(['dashboard']);
    });
  }

  close() {
    this.dialog().nativeElement.close();
    this.selectedItem.set(null);
  }
  async cancel(item: ListItem, reason: string) {
    this.failureText.set("");
    if (!reason.trim()) {
      this.failureText.set("Please enter a reason for closing!");
      return;
    }
    try {
      const response = await fetch(`/api/tickets/${item.data?.value.id}/CLOSED`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage["auth_token"]}`
        },
        body: JSON.stringify({
          notes: reason
        })
      });

      if (response.status === 401) {
        kickOut(this.router);
      }

    } catch (error) {
      console.log(error);

    } finally {
      this.close();
      this.refresh();
    }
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
      Authorization: `Bearer ${localStorage["auth_token"]}`
    }});

    if (response.status === 401) {
      kickOut(this.router);
    }

  }

  private async submitTicketStateChange(newState :string) {
    const item = this.selectedItem();

    if (!item || item.data?.type !== "ticket") {
      throw new Error("Not a ticket");
    }

    const ticketID = item.data.value.id;

    const notes = this.readTicketNotes().trim();
    if (!notes) {
      alert("Missing notes");
      throw new Error("Missing notes");
    }

    const changedByID = this.user.id;

    const response = await fetch(`/api/tickets/${ticketID}/${newState}`,{
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage["auth_token"]}`
    },
    body: JSON.stringify({
      notes: notes
    })});

    if (response.status === 401) {
      kickOut(this.router);
    }

    if (!response.ok) {
      throw new Error("State change failed");
    }
  }

  ticketStart() {
    void this.submitTicketStateChange("IN_PROGRESS");
    this.refresh();
  }
  ticketHold() {
    void this.submitTicketStateChange("ON_HOLD");
    this.refresh();
  }
  ticketResolve() {
    void this.submitTicketStateChange("RESOLVED");
    this.refresh();
  }
  ticketReject() {
    void this.submitTicketStateChange("NEW");
    this.removeAssignee();
    this.refresh();
  }
  ticketResume() {
    void this.submitTicketStateChange("IN_PROGRESS");
    this.refresh();
  }
  ticketReopen() {
    void this.submitTicketStateChange("IN_PROGRESS");
    this.refresh();
  }

}
