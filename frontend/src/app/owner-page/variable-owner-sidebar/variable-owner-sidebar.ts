import { Component, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { WorkloadSidebar } from "./workload-sidebar/workload-sidebar";
import { InboxSidebar } from "./inbox-sidebar/inbox-sidebar";

@Component({
  imports: [FormsModule, WorkloadSidebar, InboxSidebar],
  selector: "app-variable-owner-sidebar",
  styleUrl: "./variable-owner-sidebar.css",
  templateUrl: "./variable-owner-sidebar.html",
})
export class VariableOwnerSidebar {
  selectedOption = signal("Workload");

}
