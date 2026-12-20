import { Component, input } from '@angular/core';

import { ListItem } from '../util/ListItem';

@Component({
  imports: [],
  selector: 'app-horizontal-list',
  styleUrl: './horizontal-list.css',
  templateUrl: './horizontal-list.html',
})
export class HorizontalList {
  items = input<ListItem[]>([]);
}
