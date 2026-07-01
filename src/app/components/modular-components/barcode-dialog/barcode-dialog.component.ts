import { AfterViewInit, Component, ElementRef, Inject, ViewChild } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialogRef } from "@angular/material/dialog";
import JsBarcode from "jsbarcode";
import { MatIcon } from "@angular/material/icon";

// barcode-dialog.component.ts
@Component({
  template: `
    <div class="barcode-wrapper">
      <div class="barcode-header">
        <span>{{ data.label ?? data.value }}</span>
        <button mat-icon-button (click)="close()">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <div class="barcode-body">
        <svg #barcodeSvg></svg>
      </div>

      <div class="barcode-footer">
        <button mat-stroked-button (click)="print()">
          <mat-icon>print</mat-icon> Print
        </button>
      </div>
    </div>
  `,
  styles: [`
    .barcode-wrapper {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 24px;
      min-width: 320px;
    }

    .barcode-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 1rem;
      font-weight: 500;
    }

    .barcode-body {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 16px;
      background: #fff;
      border-radius: 8px;
      border: 1px solid #e0e0e0;
    }

    .barcode-footer {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }
  `],
  imports: [MatIcon]
})
export class BarcodeDialogComponent implements AfterViewInit {
  @ViewChild('barcodeSvg') barcodeSvg!: ElementRef;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { value: string, label?: string },
    private dialogRef: MatDialogRef<BarcodeDialogComponent>
  ) {}

  ngAfterViewInit() {
    JsBarcode(this.barcodeSvg.nativeElement, this.data.value, {
      format: "CODE128",
      displayValue: true,
      margin: 10,
      width: 2,
      height: 80
    });
  }

  print() {
    const svgHtml = this.barcodeSvg.nativeElement.outerHTML;
    const label = this.data.label ?? this.data.value;

    const win = window.open('', '_blank', 'width=400,height=300');
    win?.document.write(`
      <html>
        <head>
          <title>Barcode - ${label}</title>
          <style>
            body {
              margin: 0;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              height: 100vh;
              font-family: sans-serif;
            }
            svg { max-width: 100%; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          ${svgHtml}
        </body>
      </html>
    `);
    win?.document.close();
  }

  close() {
    this.dialogRef.close();
  }
}