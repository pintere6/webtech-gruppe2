import { Service } from "./Service";
import { Ticket } from "./Ticket";

export type ListItemData =
  | { type: 'service'; value: Service }
  | { type: 'ticket'; value: Ticket };

export class ListItem {
    title: string = "";
    imgUrl: string = "";
    data?: ListItemData;

    constructor(title: string, imgUrl: string, data?: ListItemData) {
        this.title = title;
        this.imgUrl = imgUrl;
        this.data = data;
    }
}
