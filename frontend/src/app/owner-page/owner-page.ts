import { Component, signal, OnInit } from '@angular/core';
import { HorizontalList } from '../horizontal-list/horizontal-list';
import { ListItem } from '../util/ListItem';

import { jwtDecode } from 'jwt-decode';

import { DecodedJWT } from '../util/DecodedToken';
import { Service } from '../util/Service';

@Component({
  imports: [HorizontalList],
  selector: 'app-owner-page',
  styleUrl: '../app.css',
  templateUrl: './owner-page.html',
})
export class OwnerPage implements OnInit {
  services = signal<ListItem[]>([]);

  async fetchServices() :Promise<Service[]> {
    const userID = jwtDecode<DecodedJWT>(localStorage["auth_token"]).id;
    const response = await fetch(`/api/services/${userID}`);
    const services = await response.json();
    return services;
  }

  insertServices(services :Service[]) {
    this.services.set(services.map(
      // todo: insert image url once database supports file upload
      service => new ListItem(service.name, "")
    ));
  }

  ngOnInit(): void {
    const services = this.fetchServices()
    .then(res => {
      for (const service of res) {
        this.insertServices(res);
      }
    })
    .catch(err => {

    })
  }
}
