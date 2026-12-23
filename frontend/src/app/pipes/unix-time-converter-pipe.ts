import { Pipe, PipeTransform } from "@angular/core";

@Pipe({
  name: "formatUnixTime",
})
export class UnixTimeConverterPipe implements PipeTransform {
  transform(value: number | string | null | undefined): string {
    if (!value && value != 0) return "";

    const num = Number(value);
    if (Number.isNaN(num)) return "";

    const ms = num < 1e12 ? num * 1000 : num;

    return new Intl.DateTimeFormat("de-AT", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(ms));
  }
}
