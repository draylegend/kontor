import { Directive } from '@angular/core';

/** Wraps its field, so the two need no id. */
@Directive({ selector: 'label[rLabel]', host: { class: 'grid gap-3 leading-snug font-medium' } })
export class Label {}
