import {
  Component,
  ElementRef,
  EventEmitter,
  inject,
  OnInit,
  Output,
  ViewChild,
} from '@angular/core';
import { BarcodeScannerService } from '../services/barcode-service';
import { map, Subscription } from 'rxjs';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-scanner',
  templateUrl: './scanner.component.html',
  styleUrls: ['./scanner.component.css'],
})
export class ScannerComponent {
  @ViewChild('videoPreview') videoElement!: ElementRef<HTMLVideoElement>;
  @Output() onScan = new EventEmitter<string>();

  private breakpointObserver = inject(BreakpointObserver);

  // Detect if mobile (screen size < 768px usually)
  isMobile = toSignal(
    this.breakpointObserver
      .observe(Breakpoints.Handset)
      .pipe(map((result) => result.matches)),
    { initialValue: false },
  );
  private scanSub?: Subscription;

  constructor(private scanner: BarcodeScannerService) {}

  ngAfterViewInit() {
    this.scanSub = this.scanner
      .scan(this.videoElement.nativeElement)
      .subscribe({
        next: (code) => this.onScan.emit(code),
        error: (err) => console.error(err),
      });
  }

  ngOnDestroy() {
    this.scanSub?.unsubscribe(); // This triggers the service cleanup!
  }
}
