import { Injectable, signal } from "@angular/core";

/** Which product list a card belongs to (analytics item_list_name). */
@Injectable()
export class ProductListContext {
  readonly name = signal("");
}
