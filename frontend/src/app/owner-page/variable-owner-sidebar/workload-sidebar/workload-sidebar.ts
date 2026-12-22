import { Component, signal, OnInit } from '@angular/core';

@Component({
  imports: [],
  selector: "app-workload-sidebar",
  styleUrl: "./workload-sidebar.css",
  templateUrl: "workload-sidebar.html",
})
export class WorkloadSidebar implements OnInit {
  assigned = signal(0);
  ongoing = signal(0);
  onHold = signal(0);
  resolved = signal(0);
  closed = signal(0);

  ngOnInit(): void {
    this.refresh();
  }

  refresh() {
    // fetch data from backend
  }
}
