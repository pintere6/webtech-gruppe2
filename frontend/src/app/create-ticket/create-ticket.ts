import { Component, inject, signal } from "@angular/core";
import { RouterLink, Router } from "@angular/router";
import { ReactiveFormsModule, FormBuilder, Validators } from "@angular/forms";
import { jwtDecode } from "jwt-decode";
import { kickOut } from "../util/kick";

import { DecodedJWT } from "../util/DecodedToken";
@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: "app-create-ticket",
  styleUrl: "./create-ticket.css",
  templateUrl: "create-ticket.html",
})
export class CreateTicket {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  user = jwtDecode<DecodedJWT>(localStorage["auth_token"]);
  id = history.state?.service_id;
  servicename = history.state?.name;
  urgency = history.state?.urgency;

  errorText = signal<string | null>(null);
  showFailedText = signal(false);

  isLoading = signal(false);
  createTicketForm = this.fb.group({
    title: ["", [Validators.required]],
    desc: ["", [Validators.required]],
    urgency: [this.urgency ?? "LOW", [Validators.required]],
  });
  async onSubmit() {
    this.isLoading = signal(true);
    if (this.createTicketForm.invalid) {
      this.showFailedText.set(true);
      this.isLoading.set(false);
      return;
    }

    const formData = this.createTicketForm.value;
    console.log(this.id);
    try {
      const response = await fetch("api/tickets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=UTF-8",
          Authorization: `Bearer ${localStorage["auth_token"]}`,
        },
        body: JSON.stringify({
          clientID: this.user.id,
          serviceID: this.id,
          title: formData.title,
          desc: formData.desc,
          urgency: formData.urgency,
        }),
      });
      if (response.status == 401) {
        kickOut(this.router);
      }
      if (!response.ok) {
        this.errorText.set("Failure during creation!");
        return;
      }

      this.router.navigate(["dashboard"]);
    } catch (error) {
      this.errorText.set("Failure during creation!");
    } finally {
      this.isLoading.set(false);
    }
  }
}
