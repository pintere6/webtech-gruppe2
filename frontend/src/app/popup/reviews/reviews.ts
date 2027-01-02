import { Component, computed, input } from '@angular/core';
import { UnixTimeConverterPipe } from '../../pipes/unix-time-converter-pipe';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [UnixTimeConverterPipe, FormsModule],
  selector: 'app-reviews',
  styleUrl: './reviews.css',
  templateUrl: './reviews.html',
})
export class Reviews {
  readonly stars =[1,2,3,4,5];
  reviews = input<
    { ticket_id: number; message: string; rating: number; created_at: number }[]
  >([]);
 
}
