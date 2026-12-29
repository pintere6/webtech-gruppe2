import { Component, signal } from "@angular/core";

@Component({
  imports: [],
  selector: "app-filter",
  styleUrl: "./filter.css",
  template: `
    <div class="filter-container">
      <button class="filter-button" (click)="toggleFilter()">
        Filter
        <span>{{ isOpen() ? "▲" : "▼" }}</span>
      </button>

      @if (isOpen()) {
        <div class="filter-content">
          <ng-content></ng-content>
        </div>
      }
    </div>
  `,
})
export class Filter {
  isOpen = signal(false);

  toggleFilter() {
    this.isOpen.update((value) => !value);
  }
}
