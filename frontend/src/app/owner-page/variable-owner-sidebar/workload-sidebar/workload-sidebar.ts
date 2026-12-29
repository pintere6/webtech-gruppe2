import { Component, signal, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';

import { jwtDecode } from 'jwt-decode';

import { DecodedJWT } from '../../../util/DecodedToken';
import { kickOut } from '../../../util/kick';

class Statistic {
  status: TicketStatus;
  ticket_count: number;
  constructor(status: TicketStatus, ticket_count: number) {
    this.status = status;
    this.ticket_count = ticket_count;
  }
}

type TicketStatus =
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'ON_HOLD'
  | 'RESOLVED'
  | 'CLOSED';

@Component({
  imports: [],
  selector: 'app-workload-sidebar',
  styleUrl: './workload-sidebar.css',
  templateUrl: 'workload-sidebar.html',
})
export class WorkloadSidebar implements OnInit {
  statistics = {
    ASSIGNED: signal<number | string>(NaN),
    IN_PROGRESS: signal<number | string>(NaN),
    ON_HOLD: signal<number | string>(NaN),
    RESOLVED: signal<number | string>(NaN),
    CLOSED: signal<number | string>(NaN),
  };

  user = jwtDecode<DecodedJWT>(localStorage['auth_token']);

  private router = inject(Router);

  ngOnInit(): void {
    this.refresh();
  }

  async fetchStatistics(): Promise<Statistic[]> {
    const response = await fetch(`/api/tickets/workload/${this.user.id}`, {
      headers: { Authorization: `Bearer ${localStorage['auth_token']}` },
    });

    if (response.status === 401) {
      kickOut(this.router);
    }

    const statistics = await response.json();

    return statistics;
  }

  refresh() {
    this.fetchStatistics()
      .then((response: Statistic[]) => {
        // set all to zero so they don't stay NaN when there
        // are zero tickets with a certain state
        this.statistics.ASSIGNED.set(0);
        this.statistics.IN_PROGRESS.set(0);
        this.statistics.ON_HOLD.set(0);
        this.statistics.RESOLVED.set(0);
        this.statistics.CLOSED.set(0);

        for (let stat of response) {
          this.statistics[stat.status].set(stat.ticket_count);
        }
      })
      .catch((error) => {
        this.statistics.ASSIGNED.set('?');
        this.statistics.IN_PROGRESS.set('?');
        this.statistics.ON_HOLD.set('?');
        this.statistics.RESOLVED.set('?');
        this.statistics.CLOSED.set('?');
      });
  }
}
